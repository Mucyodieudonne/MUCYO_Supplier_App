import jwt
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .models import Supplier, PurchaseOrder, POItem
from .serializers import SupplierSerializer, PurchaseOrderSerializer, POItemSerializer
from django.db.models import Sum
from decimal import Decimal

# Set the limit for automatic approval
APPROVAL_THRESHOLD = Decimal('1000.00')


class SupplierListCreateView(APIView):
    def get(self, request):
        suppliers = Supplier.objects.all()
        serializer = SupplierSerializer(suppliers, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = SupplierSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class PurchaseOrderListCreateView(APIView):
    def get(self, request):
        orders = PurchaseOrder.objects.all()
        serializer = PurchaseOrderSerializer(orders, many=True)
        return Response(serializer.data)

    def post(self, request):
        auth_header = request.headers.get('Authorization')
        if not auth_header:
            return Response({"error": "No token provided"}, status=status.HTTP_401_UNAUTHORIZED)

        token = auth_header.split(' ')[1]

        try:
            decoded = jwt.decode(token, options={"verify_signature": False})
            user_id = decoded.get('sub')
        except Exception as e:
            return Response({"error": "Invalid token"}, status=status.HTTP_401_UNAUTHORIZED)

        total = Decimal(str(request.data.get('total', 0)))

        # RULE: Orders above a limit need approval
        status_val = 'pending' if total > APPROVAL_THRESHOLD else 'approved'

        data = request.data.copy()
        data['status'] = status_val
        data['created_by'] = user_id

        serializer = PurchaseOrderSerializer(data=data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class PurchaseOrderDetailView(APIView):
    def get_object(self, pk):
        try:
            return PurchaseOrder.objects.get(pk=pk)
        except PurchaseOrder.DoesNotExist:
            return None

    # <-- THIS IS THE NEW METHOD FOR THE DETAIL PAGE -->
    def get(self, request, pk):
        order = self.get_object(pk)
        if not order:
            return Response({"error": "Order not found"}, status=status.HTTP_404_NOT_FOUND)
        serializer = PurchaseOrderSerializer(order)
        return Response(serializer.data)

    def patch(self, request, pk):
        order = self.get_object(pk)
        if not order:
            return Response({"error": "Order not found"}, status=status.HTTP_404_NOT_FOUND)

        auth_header = request.headers.get('Authorization')
        if not auth_header:
            return Response({"error": "No token provided"}, status=status.HTTP_401_UNAUTHORIZED)

        token = auth_header.split(' ')[1]
        try:
            decoded = jwt.decode(token, options={"verify_signature": False})
            approver_id = decoded.get('sub')

            user_metadata = decoded.get('user_metadata', {})
            app_metadata = decoded.get('app_metadata', {})
            user_role = user_metadata.get('role') or app_metadata.get('role')

            print("FULL TOKEN DATA:", decoded)
            print(f"DEBUG: User ID: {approver_id}, Role from token: {user_role}")

        except Exception as e:
            return Response({"error": "Invalid token"}, status=status.HTTP_401_UNAUTHORIZED)

        action = request.data.get('action')

        if action == 'approve':
            # RULE: Must be an approver to approve!
            if user_role != 'approver':
                return Response(
                    {"error": "Only users with the approver role can approve orders"},
                    status=status.HTTP_403_FORBIDDEN,
                )

            # RULE: Nobody can approve their own order
            if str(order.created_by) == str(approver_id):
                return Response(
                    {"error": "You cannot approve your own order"},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            order.status = 'approved'
            order.save()
            return Response({"message": "Order approved successfully"})

        return Response({"error": "Invalid action"}, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        order = self.get_object(pk)
        if not order:
            return Response({"error": "Order not found"}, status=status.HTTP_404_NOT_FOUND)
        order.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class POItemListCreateView(APIView):
    def get(self, request):
        items = POItem.objects.all()
        serializer = POItemSerializer(items, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = POItemSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class AnalyticsView(APIView):
    def get(self, request):
        suppliers = Supplier.objects.all()
        result = []
        for s in suppliers:
            total_spent = PurchaseOrder.objects.filter(
                supplier=s, status='approved'
            ).aggregate(Sum('total'))['total__sum']
            result.append({
                "supplier_id": s.id,
                "supplier_name": s.name,
                "total_spent": total_spent if total_spent else 0
            })
        return Response(result)
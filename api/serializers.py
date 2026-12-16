from rest_framework import serializers
from .models import Supplier, PurchaseOrder, POItem

class SupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Supplier
        fields = '__all__'

class POItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = POItem
        fields = '__all__'

class PurchaseOrderSerializer(serializers.ModelSerializer):
    items = POItemSerializer(many=True, read_only=True, source='poitem_set')
    
    class Meta:
        model = PurchaseOrder
        fields = '__all__'
        read_only_fields = ['id']  # <--- THIS IS THE NEW LINE
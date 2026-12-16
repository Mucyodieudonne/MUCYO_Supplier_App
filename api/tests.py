import jwt
from django.urls import reverse
from django.db import connection
from rest_framework import status
from rest_framework.test import APITestCase
from .models import Supplier, PurchaseOrder
import uuid
from unittest.mock import patch


def setUpModule():
    with connection.cursor() as cursor:
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS suppliers (
                id char(32) PRIMARY KEY,
                name text NOT NULL,
                phone text NOT NULL
            )
        """)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS purchase_orders (
                id char(32) PRIMARY KEY,
                supplier_id char(32) NOT NULL,
                status text NOT NULL,
                total decimal NOT NULL,
                created_by char(32) NOT NULL
            )
        """)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS po_items (
                id char(32) PRIMARY KEY,
                po_id char(32) NOT NULL,
                item text NOT NULL,
                qty integer NOT NULL,
                price decimal NOT NULL
            )
        """)


class PurchaseOrderTests(APITestCase):

    def setUp(self):
        self.supplier = Supplier.objects.create(
            id=uuid.uuid4(),
            name="Test Supplier",
            phone="1234567890"
        )
        self.create_url = reverse('order-list')

    # TEST 1: Success (Valid Data)
    @patch('jwt.decode')
    def test_create_order_success(self, mock_decode):
        mock_decode.return_value = {'sub': str(uuid.uuid4())}

        self.client.credentials(HTTP_AUTHORIZATION='Bearer fake-token')
        data = {'supplier': self.supplier.id, 'total': 500}
        response = self.client.post(self.create_url, data, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['status'], 'approved')

    # TEST 2: Bad Input (Missing total)
    @patch('jwt.decode')
    def test_create_order_bad_input(self, mock_decode):
        mock_decode.return_value = {'sub': str(uuid.uuid4())}

        self.client.credentials(HTTP_AUTHORIZATION='Bearer fake-token')
        data = {'supplier': self.supplier.id}
        response = self.client.post(self.create_url, data, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # TEST 3: No Token Provided
    def test_create_order_no_token(self):
        data = {'supplier': self.supplier.id, 'total': 500}
        response = self.client.post(self.create_url, data, format='json')

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # TEST 4: Wrong Role trying to approve
    @patch('jwt.decode')
    def test_approve_order_wrong_role(self, mock_decode):
        order = PurchaseOrder.objects.create(
            id=uuid.uuid4(), supplier=self.supplier, status='pending',
            total=2000, created_by=uuid.uuid4()
        )
        url = reverse('order-detail', args=[order.id])

        mock_decode.return_value = {'sub': str(uuid.uuid4()), 'user_metadata': {'role': 'buyer'}}
        self.client.credentials(HTTP_AUTHORIZATION='Bearer fake-token')

        response = self.client.patch(url, {'action': 'approve'}, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    # TEST 5: Self-Approve Rule
    @patch('jwt.decode')
    def test_approve_own_order(self, mock_decode):
        user_id = str(uuid.uuid4())

        order = PurchaseOrder.objects.create(
            id=uuid.uuid4(), supplier=self.supplier, status='pending',
            total=2000, created_by=user_id
        )
        url = reverse('order-detail', args=[order.id])

        mock_decode.return_value = {'sub': user_id, 'user_metadata': {'role': 'approver'}}
        self.client.credentials(HTTP_AUTHORIZATION='Bearer fake-token')

        response = self.client.patch(url, {'action': 'approve'}, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data['error'], "You cannot approve your own order")
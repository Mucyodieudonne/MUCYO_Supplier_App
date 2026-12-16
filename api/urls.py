from django.urls import path
from .views import (
    SupplierListCreateView,
    PurchaseOrderListCreateView,
    PurchaseOrderDetailView,
    POItemListCreateView,
    AnalyticsView,
)

urlpatterns = [
    path('suppliers/', SupplierListCreateView.as_view(), name='supplier-list'),
    path('orders/', PurchaseOrderListCreateView.as_view(), name='order-list'),
    path('orders/<uuid:pk>/', PurchaseOrderDetailView.as_view(), name='order-detail'),
    path('po-items/', POItemListCreateView.as_view(), name='poitem-list'),
    path('analytics/', AnalyticsView.as_view(), name='analytics'),
]
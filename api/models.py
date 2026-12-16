import uuid
from django.db import models

class Supplier(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4)
    name = models.TextField()
    phone = models.TextField()

    class Meta:
        managed = False # Tells Django the table already exists
        db_table = 'suppliers'

class PurchaseOrder(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4)
    supplier = models.ForeignKey(Supplier, models.DO_NOTHING)
    status = models.TextField()
    total = models.DecimalField(max_digits=12, decimal_places=2)
    created_by = models.UUIDField()

    class Meta:
        managed = False
        db_table = 'purchase_orders'

class POItem(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4)
    po = models.ForeignKey(PurchaseOrder, models.DO_NOTHING)
    item = models.TextField()
    qty = models.IntegerField()
    price = models.DecimalField(max_digits=12, decimal_places=2)

    class Meta:
        managed = False
        db_table = 'po_items'
from rest_framework.routers import SimpleRouter

from orders.views import ProductCatalogViewSet, PurchaseOrderViewSet

router = SimpleRouter(trailing_slash=False)
router.register("orders", PurchaseOrderViewSet, basename="purchase-orders")
router.register("products", ProductCatalogViewSet, basename="purchase-products")

urlpatterns = router.urls

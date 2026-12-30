
from django.urls import path

from .views import (
    CartDetailAPIView,
    AddToCartAPIView,
    UpdateCartItemAPIView,
    RemoveCartItemAPIView,
)

urlpatterns = [
    path('', CartDetailAPIView.as_view(), name='cart-detail'),
    path('add/', AddToCartAPIView.as_view(), name='cart-add'),
    path('update/<int:item_id>/', UpdateCartItemAPIView.as_view(), name='cart-update'),
    path('remove/<int:item_id>/', RemoveCartItemAPIView.as_view(), name='cart-remove'),
]

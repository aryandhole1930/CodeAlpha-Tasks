
import uuid

from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Order, OrderItem
from .serializers import OrderSerializer
from apps.cart.models import Cart
from apps.products.models import Product


class PlaceOrderAPIView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        buy_now = request.data.get('buy_now', False)

        # BUY NOW: use only the selected product and quantity.
        if buy_now is True:
            product_id = request.data.get('product_id')
            quantity = request.data.get('quantity')

            if not product_id or not str(product_id).isdigit():
                return Response(
                    {'error': 'Please provide a valid product ID.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            try:
                quantity = int(quantity)
            except (TypeError, ValueError):
                return Response(
                    {'error': 'Please provide a valid quantity.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if quantity < 1:
                return Response(
                    {'error': 'Quantity must be at least 1.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            product = get_object_or_404(
                Product.objects.select_for_update(),
                id=int(product_id)
            )

            order_items = [(product, quantity)]
            cart = None

        # NORMAL CHECKOUT: use the customer's entire cart.
        else:
            cart = get_object_or_404(
                Cart,
                user=request.user
            )

            cart_items = list(
                cart.items.select_related('product').all()
            )

            if not cart_items:
                return Response(
                    {'error': 'Your cart is empty.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            product_ids = [item.product_id for item in cart_items]

            locked_products = {
                product.id: product
                for product in Product.objects.select_for_update().filter(
                    id__in=product_ids
                )
            }

            order_items = []

            for item in cart_items:
                product = locked_products.get(item.product_id)

                if product is None:
                    return Response(
                        {'error': 'A product in your cart is unavailable.'},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                order_items.append((product, item.quantity))

        # Validate stock and calculate total.
        total_amount = 0

        for product, quantity in order_items:
            if not product.is_available or quantity > product.stock:
                return Response(
                    {
                        'error': (
                            f'Insufficient stock or unavailable product: '
                            f'{product.name}'
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            total_amount += product.price * quantity

        # Validate shipping information.
        shipping_address = request.data.get('shipping_address')
        city = request.data.get('city')
        state = request.data.get('state')
        postal_code = request.data.get('postal_code')
        phone = request.data.get('phone')

        required_fields = {
            'shipping_address': shipping_address,
            'city': city,
            'state': state,
            'postal_code': postal_code,
            'phone': phone,
        }

        missing_fields = [
            field for field, value in required_fields.items()
            if not value or not str(value).strip()
        ]

        if missing_fields:
            return Response(
                {
                    'error': 'Please provide all shipping details.',
                    'missing_fields': missing_fields
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        payment_method = request.data.get('payment_method', 'cod')

        if payment_method not in ['cod', 'online']:
            return Response(
                {'error': 'Invalid payment method.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Create the order.
        order = Order.objects.create(
            user=request.user,
            order_number=f"ORD-{uuid.uuid4().hex[:12].upper()}",
            total_amount=total_amount,
            payment_method=payment_method,
            payment_status='pending',
            shipping_address=shipping_address,
            city=city,
            state=state,
            postal_code=postal_code,
            phone=phone,
        )

        # Create order items and reduce stock.
        for product, quantity in order_items:
            OrderItem.objects.create(
                order=order,
                product=product,
                product_name=product.name,
                price=product.price,
                quantity=quantity,
            )

            product.stock -= quantity
            product.save(update_fields=['stock'])

        # Clear the cart only for normal cart checkout.
        if cart is not None:
            cart.items.all().delete()

        serializer = OrderSerializer(order)

        return Response(
            {
                'message': 'Order placed successfully.',
                'order': serializer.data
            },
            status=status.HTTP_201_CREATED
        )


class OrderListAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        orders = Order.objects.filter(
            user=request.user
        ).order_by('-created_at')

        serializer = OrderSerializer(
            orders,
            many=True
        )

        return Response(serializer.data)


class OrderDetailAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, order_id):
        order = get_object_or_404(
            Order,
            id=order_id,
            user=request.user
        )

        serializer = OrderSerializer(order)

        return Response(serializer.data)


class CancelOrderAPIView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request, order_id):
        order = get_object_or_404(
            Order.objects.select_for_update(),
            id=order_id,
            user=request.user
        )

        # Prevent repeated cancellation and stock restoration.
        if order.status == 'cancelled':
            return Response(
                {'error': 'This order has already been cancelled.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Orders cannot be cancelled after shipping or delivery.
        if order.status not in ['pending', 'confirmed']:
            return Response(
                {'error': 'This order can no longer be cancelled.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        order_items = list(
            order.items.all()
        )

        # Ensure all associated products still exist.
        if any(item.product_id is None for item in order_items):
            return Response(
                {'error': 'A product is no longer available for stock restoration.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        product_ids = sorted({
            item.product_id for item in order_items
        })

        locked_products = {
            product.id: product
            for product in Product.objects.select_for_update().filter(
                id__in=product_ids
            ).order_by('id')
        }

        # Restore stock.
        for item in order_items:
            product = locked_products.get(item.product_id)

            if product is None:
                return Response(
                    {'error': 'Unable to restore product inventory.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            product.stock += item.quantity
            product.save(update_fields=['stock'])

        # Mark the order as cancelled.
        order.status = 'cancelled'
        order.save(update_fields=['status', 'updated_at'])

        serializer = OrderSerializer(order)

        return Response(
            {
                'message': 'Order cancelled successfully. Stock restored.',
                'order': serializer.data
            },
            status=status.HTTP_200_OK
        )

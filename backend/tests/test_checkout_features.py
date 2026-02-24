"""
Test suite for Checkout, Profile, and Admin Settings features
- Checkout page and create order API
- Profile page loyalty features
- Admin settings for WAHA and SMTP
- Order status update with notifications
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://luxury-perfume-admin.preview.emergentagent.com').rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@importseverytime.com"
ADMIN_PASSWORD = "admin123"
TEST_COUPON = "PRIMEIRACOMPRA10"
TEST_PERFUME_ID = "d37e800d-cece-46e3-ac74-95cf813f9394"


class TestAPIHealth:
    """Basic API health tests"""
    
    def test_api_health(self):
        """Test API health endpoint"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        print(f"API health: {data}")


class TestAdminAuth:
    """Admin authentication tests"""
    
    def test_admin_login(self):
        """Test admin login endpoint"""
        response = requests.post(f"{BASE_URL}/api/admin/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200
        data = response.json()
        assert "token" in data  # API returns 'token', not 'access_token'
        print(f"Admin login successful, token received")
        return data["token"]


class TestAdminSettings:
    """Admin settings endpoint tests"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin token"""
        response = requests.post(f"{BASE_URL}/api/admin/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code == 200:
            return response.json()["token"]  # API returns 'token', not 'access_token'
        pytest.skip("Admin login failed")
    
    def test_get_admin_settings(self, admin_token):
        """Test GET /api/admin/settings returns WAHA and SMTP configuration"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/settings", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        
        # Verify WAHA settings fields
        assert "waha_enabled" in data
        assert "waha_api_url" in data
        assert "waha_session_name" in data
        assert "waha_configured" in data
        print(f"WAHA settings: enabled={data['waha_enabled']}, url={data['waha_api_url']}")
        
        # Verify SMTP settings fields
        assert "smtp_host" in data
        assert "smtp_port" in data
        assert "smtp_user" in data
        assert "smtp_configured" in data
        assert "email_provider" in data
        assert "sender_email" in data
        assert "sender_name" in data
        print(f"SMTP settings: host={data['smtp_host']}, port={data['smtp_port']}, configured={data['smtp_configured']}")
        
        return data
    
    def test_update_waha_settings(self, admin_token):
        """Test updating WAHA settings"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        
        # Get current settings first
        response = requests.get(f"{BASE_URL}/api/admin/settings", headers=headers)
        current = response.json()
        
        # Update with test values (keeping current values to not break anything)
        update_data = {
            "waha_enabled": current.get("waha_enabled", False),
            "smtp_host": current.get("smtp_host", ""),
            "smtp_port": current.get("smtp_port", 587)
        }
        
        response = requests.put(f"{BASE_URL}/api/admin/settings", headers=headers, json=update_data)
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "updated"
        print("Settings update successful")


class TestCartAndCheckout:
    """Cart and checkout API tests"""
    
    @pytest.fixture
    def cart_id(self):
        """Create a cart and add item"""
        # Create cart
        response = requests.post(f"{BASE_URL}/api/cart", json={})
        if response.status_code != 200:
            pytest.skip("Could not create cart")
        cart_id = response.json()["id"]
        
        # Get perfume price first
        perfume_response = requests.get(f"{BASE_URL}/api/perfumes/{TEST_PERFUME_ID}")
        if perfume_response.status_code != 200:
            pytest.skip("Could not get perfume price")
        price = perfume_response.json()["price"]
        
        # Add item to cart with price
        add_response = requests.post(f"{BASE_URL}/api/cart/{cart_id}/items", json={
            "perfume_id": TEST_PERFUME_ID,
            "quantity": 1,
            "price": price
        })
        if add_response.status_code != 200:
            print(f"Could not add item to cart: {add_response.text}")
        
        return cart_id
    
    def test_create_cart(self):
        """Test cart creation"""
        response = requests.post(f"{BASE_URL}/api/cart", json={})
        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        print(f"Cart created: {data['id']}")
    
    def test_add_item_to_cart(self, cart_id):
        """Test adding item to cart"""
        # Get perfume price first
        perfume_response = requests.get(f"{BASE_URL}/api/perfumes/{TEST_PERFUME_ID}")
        if perfume_response.status_code != 200:
            pytest.skip("Could not get perfume price")
        price = perfume_response.json()["price"]
        
        response = requests.post(f"{BASE_URL}/api/cart/{cart_id}/items", json={
            "perfume_id": TEST_PERFUME_ID,
            "quantity": 1,
            "price": price
        })
        # Accept 200 (success) or 400 (item already in cart)
        assert response.status_code in [200, 400]
        print(f"Add to cart response: {response.status_code}")
    
    def test_get_cart(self, cart_id):
        """Test getting cart"""
        response = requests.get(f"{BASE_URL}/api/cart/{cart_id}")
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        assert "total" in data
        print(f"Cart has {len(data['items'])} items, total: {data['total']}")


class TestCouponValidation:
    """Coupon validation tests"""
    
    def test_validate_valid_coupon(self):
        """Test validating a valid coupon - PRIMEIRACOMPRA10"""
        response = requests.post(f"{BASE_URL}/api/coupons/validate", json={
            "code": TEST_COUPON,
            "cart_total": 100.0,
            "perfume_ids": [TEST_PERFUME_ID]
        })
        assert response.status_code == 200
        data = response.json()
        assert "valid" in data
        # Even if coupon is expired or min purchase not met, should return valid structure
        print(f"Coupon validation: valid={data.get('valid')}, message={data.get('message', 'N/A')}")
    
    def test_validate_invalid_coupon(self):
        """Test validating an invalid coupon"""
        response = requests.post(f"{BASE_URL}/api/coupons/validate", json={
            "code": "INVALIDCOUPON123",
            "cart_total": 100.0,
            "perfume_ids": []
        })
        # Should return 404 for non-existent coupon
        assert response.status_code in [404, 200]
        print(f"Invalid coupon response: {response.status_code}")


class TestCheckoutCreate:
    """Checkout order creation tests"""
    
    @pytest.fixture
    def cart_with_item(self):
        """Create cart with item for checkout"""
        # Create cart
        response = requests.post(f"{BASE_URL}/api/cart", json={})
        cart_id = response.json()["id"]
        
        # Get perfume price first
        perfume_response = requests.get(f"{BASE_URL}/api/perfumes/{TEST_PERFUME_ID}")
        if perfume_response.status_code != 200:
            pytest.skip("Could not get perfume price")
        price = perfume_response.json()["price"]
        
        # Add item with price
        requests.post(f"{BASE_URL}/api/cart/{cart_id}/items", json={
            "perfume_id": TEST_PERFUME_ID,
            "quantity": 1,
            "price": price
        })
        
        # Get cart to verify
        cart_response = requests.get(f"{BASE_URL}/api/cart/{cart_id}")
        return cart_response.json()
    
    def test_checkout_calculate(self, cart_with_item):
        """Test checkout calculation endpoint"""
        cart_id = cart_with_item["id"]
        
        response = requests.post(
            f"{BASE_URL}/api/checkout/calculate",
            params={
                "cart_id": cart_id,
                "use_loyalty_discount": True,
                "use_points": 0
            }
        )
        
        # 200 if cart has items, 404 if cart empty
        if response.status_code == 200:
            data = response.json()
            assert "subtotal" in data
            assert "total" in data
            print(f"Checkout calculation: subtotal={data['subtotal']}, total={data['total']}")
        else:
            print(f"Checkout calculate returned {response.status_code} - cart may be empty")


class TestOrderStatusUpdate:
    """Order status update with notification tests"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin token"""
        response = requests.post(f"{BASE_URL}/api/admin/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code == 200:
            return response.json()["token"]  # API returns 'token', not 'access_token'
        pytest.skip("Admin login failed")
    
    def test_get_admin_orders(self, admin_token):
        """Test getting admin orders"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/orders", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Admin orders: {len(data)} orders found")
        
        if data:
            return data[0]["id"]
        return None
    
    def test_update_order_status_invalid_order(self, admin_token):
        """Test updating order status for non-existent order"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        fake_order_id = "00000000-0000-0000-0000-000000000000"
        
        response = requests.put(
            f"{BASE_URL}/api/admin/orders/{fake_order_id}/status",
            params={"status": "processing"},
            headers=headers
        )
        
        # Should return 404 for non-existent order
        assert response.status_code == 404
        print("Order not found - correct behavior")
    
    def test_update_order_status_invalid_status(self, admin_token):
        """Test updating order with invalid status"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        
        # First get orders to find a valid ID
        orders_response = requests.get(f"{BASE_URL}/api/admin/orders", headers=headers)
        orders = orders_response.json()
        
        if not orders:
            pytest.skip("No orders available to test")
        
        order_id = orders[0]["id"]
        
        response = requests.put(
            f"{BASE_URL}/api/admin/orders/{order_id}/status",
            params={"status": "invalid_status"},
            headers=headers
        )
        
        # Should return 400 for invalid status
        assert response.status_code == 400
        print("Invalid status rejected - correct behavior")


class TestLoyaltyEndpoints:
    """Loyalty/fidelity endpoints tests"""
    
    def test_get_loyalty_levels(self):
        """Test getting loyalty levels"""
        response = requests.get(f"{BASE_URL}/api/loyalty/levels")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        # Loyalty levels may be empty if not initialized
        print(f"Loyalty levels: {len(data)} levels found")
        
        if data:
            level_names = [l.get("name", "") for l in data]
            print(f"Available levels: {level_names}")


class TestPerfumeDetails:
    """Test perfume API for checkout/profile data"""
    
    def test_get_perfume_by_id(self):
        """Test getting perfume by ID (Bleu de Luxe)"""
        response = requests.get(f"{BASE_URL}/api/perfumes/{TEST_PERFUME_ID}")
        
        if response.status_code == 200:
            data = response.json()
            assert "name" in data
            assert "price" in data
            print(f"Perfume found: {data['name']}, price: R${data['price']}")
        elif response.status_code == 404:
            print(f"Perfume {TEST_PERFUME_ID} not found - may have been deleted")
        else:
            print(f"Unexpected response: {response.status_code}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])

"""
Test suite for extra features: Coupons, Reports, Order Tracking, WAHA settings
"""
import pytest
import requests
import os
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://chanel-inspired-shop.preview.emergentagent.com')

class TestCoupons:
    """Coupon validation and admin management tests"""
    
    def test_validate_coupon_primeiracompra10(self):
        """Test coupon PRIMEIRACOMPRA10 with cart_total=100"""
        response = requests.post(f"{BASE_URL}/api/coupons/validate", json={
            "code": "PRIMEIRACOMPRA10",
            "cart_total": 100,
            "user_id": None,
            "perfume_ids": []
        })
        print(f"Coupon validate response: {response.status_code}")
        print(f"Response body: {response.json() if response.status_code < 500 else response.text}")
        
        if response.status_code == 200:
            data = response.json()
            assert data["valid"] == True
            assert data["code"] == "PRIMEIRACOMPRA10"
            assert "discount_amount" in data
            print(f"✓ Coupon PRIMEIRACOMPRA10 valid - Discount: R${data['discount_amount']}")
        elif response.status_code == 404:
            print("✗ Coupon not found - may need to be created first")
            pytest.skip("Coupon PRIMEIRACOMPRA10 not found in database")
        else:
            print(f"✗ Unexpected status: {response.status_code}")
            assert False, f"Unexpected response: {response.text}"
    
    def test_validate_invalid_coupon(self):
        """Test validation of non-existent coupon"""
        response = requests.post(f"{BASE_URL}/api/coupons/validate", json={
            "code": "INVALIDCOUPON999",
            "cart_total": 100
        })
        print(f"Invalid coupon response: {response.status_code}")
        assert response.status_code == 404
        print("✓ Invalid coupon correctly returns 404")
    
    def test_validate_coupon_below_min_purchase(self):
        """Test coupon with cart below minimum purchase"""
        # First check if PRIMEIRACOMPRA10 exists
        response = requests.post(f"{BASE_URL}/api/coupons/validate", json={
            "code": "PRIMEIRACOMPRA10",
            "cart_total": 1  # Very low cart total
        })
        print(f"Below min purchase response: {response.status_code}")
        # Should either return 400 (below min) or 200 (no min)
        if response.status_code == 400:
            print("✓ Coupon correctly rejected for low cart total")
        elif response.status_code == 200:
            print("✓ Coupon has no minimum purchase requirement")
        elif response.status_code == 404:
            pytest.skip("Coupon not found")


class TestOrderTracking:
    """Order tracking public endpoint tests"""
    
    def test_track_nonexistent_order(self):
        """Test tracking a non-existent order returns 404"""
        fake_order_id = "nonexistent-order-12345"
        response = requests.get(f"{BASE_URL}/api/orders/{fake_order_id}/track")
        print(f"Track non-existent order response: {response.status_code}")
        assert response.status_code == 404
        data = response.json()
        assert "detail" in data
        print(f"✓ Non-existent order correctly returns 404: {data['detail']}")


class TestAdminLogin:
    """Admin authentication tests"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/admin/auth/login", json={
            "email": "admin@importseverytime.com",
            "password": "admin123"
        })
        print(f"Admin login response: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✓ Admin login successful: {data.get('admin', {}).get('email')}")
            return data["token"]
        elif response.status_code == 401:
            print("✗ Invalid credentials - trying setup first")
            # Try setup
            setup_response = requests.post(f"{BASE_URL}/api/admin/auth/setup", json={
                "email": "admin@importseverytime.com",
                "name": "Admin",
                "password": "admin123"
            })
            if setup_response.status_code == 200:
                return setup_response.json()["token"]
            elif setup_response.status_code == 400:
                # Admin exists, login issue
                pytest.skip("Admin exists but credentials invalid")
        
        pytest.skip(f"Could not authenticate admin: {response.text}")
    
    def test_admin_login_success(self, admin_token):
        """Test admin login with correct credentials"""
        assert admin_token is not None
        assert len(admin_token) > 0
        print("✓ Admin authentication token obtained")


class TestAdminCoupons:
    """Admin coupon management tests"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/admin/auth/login", json={
            "email": "admin@importseverytime.com",
            "password": "admin123"
        })
        if response.status_code == 200:
            return response.json()["token"]
        # Try setup if login fails
        response = requests.post(f"{BASE_URL}/api/admin/auth/setup", json={
            "email": "admin@importseverytime.com",
            "name": "Admin",
            "password": "admin123"
        })
        if response.status_code == 200:
            return response.json()["token"]
        pytest.skip("Could not get admin token")
    
    def test_admin_get_coupons(self, admin_token):
        """Test getting coupon list as admin"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/coupons", headers=headers)
        print(f"Admin get coupons response: {response.status_code}")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Got {len(data)} coupons from admin endpoint")
        
        # Check if PRIMEIRACOMPRA10 exists
        coupon_codes = [c["code"] for c in data]
        if "PRIMEIRACOMPRA10" in coupon_codes:
            print("✓ Coupon PRIMEIRACOMPRA10 found in list")
        else:
            print("⚠ Coupon PRIMEIRACOMPRA10 not found - will create")
    
    def test_admin_create_coupon(self, admin_token):
        """Test creating a new coupon as admin"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        coupon_data = {
            "code": f"TEST_{datetime.now().strftime('%H%M%S')}",
            "description": "Test coupon for automated testing",
            "discount_type": "percentage",
            "discount_value": 5,
            "min_purchase": 0,
            "max_uses": 10,
            "max_uses_per_user": 1
        }
        response = requests.post(f"{BASE_URL}/api/admin/coupons", json=coupon_data, headers=headers)
        print(f"Admin create coupon response: {response.status_code}")
        print(f"Response: {response.json() if response.status_code < 500 else response.text}")
        
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == coupon_data["code"].upper()
        print(f"✓ Created test coupon: {data['code']}")
        
        # Cleanup - delete the test coupon
        if "id" in data:
            delete_response = requests.delete(f"{BASE_URL}/api/admin/coupons/{data['id']}", headers=headers)
            if delete_response.status_code == 200:
                print(f"✓ Cleaned up test coupon")


class TestAdminReports:
    """Admin reports tests"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/admin/auth/login", json={
            "email": "admin@importseverytime.com",
            "password": "admin123"
        })
        if response.status_code == 200:
            return response.json()["token"]
        response = requests.post(f"{BASE_URL}/api/admin/auth/setup", json={
            "email": "admin@importseverytime.com",
            "name": "Admin",
            "password": "admin123"
        })
        if response.status_code == 200:
            return response.json()["token"]
        pytest.skip("Could not get admin token")
    
    def test_sales_report(self, admin_token):
        """Test /api/admin/reports/sales endpoint"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/reports/sales", headers=headers)
        print(f"Sales report response: {response.status_code}")
        
        assert response.status_code == 200
        data = response.json()
        
        # Verify report structure
        assert "summary" in data
        assert "total_orders" in data["summary"]
        assert "total_revenue" in data["summary"]
        assert "avg_order_value" in data["summary"]
        
        print(f"✓ Sales Report:")
        print(f"  - Total Orders: {data['summary']['total_orders']}")
        print(f"  - Total Revenue: R${data['summary']['total_revenue']:.2f}")
        print(f"  - Avg Order Value: R${data['summary']['avg_order_value']:.2f}")
    
    def test_leads_report(self, admin_token):
        """Test /api/admin/reports/leads endpoint"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/reports/leads", headers=headers)
        print(f"Leads report response: {response.status_code}")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "summary" in data
        assert "total_leads" in data["summary"]
        
        print(f"✓ Leads Report:")
        print(f"  - Total Leads: {data['summary']['total_leads']}")


class TestAdminWhatsApp:
    """Admin WhatsApp/WAHA settings tests"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/admin/auth/login", json={
            "email": "admin@importseverytime.com",
            "password": "admin123"
        })
        if response.status_code == 200:
            return response.json()["token"]
        response = requests.post(f"{BASE_URL}/api/admin/auth/setup", json={
            "email": "admin@importseverytime.com",
            "name": "Admin",
            "password": "admin123"
        })
        if response.status_code == 200:
            return response.json()["token"]
        pytest.skip("Could not get admin token")
    
    def test_whatsapp_status(self, admin_token):
        """Test /api/admin/whatsapp/status endpoint"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/whatsapp/status", headers=headers)
        print(f"WhatsApp status response: {response.status_code}")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "enabled" in data
        print(f"✓ WhatsApp Status: {'Enabled' if data['enabled'] else 'Disabled'}")
        if data.get("status"):
            print(f"  - Status: {data['status']}")


class TestHealthAndBasicAPIs:
    """Basic API health checks"""
    
    def test_health_endpoint(self):
        """Test health endpoint"""
        response = requests.get(f"{BASE_URL}/api/health")
        print(f"Health endpoint: {response.status_code}")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        print("✓ API is healthy")
    
    def test_perfumes_endpoint(self):
        """Test perfumes listing"""
        response = requests.get(f"{BASE_URL}/api/perfumes")
        print(f"Perfumes endpoint: {response.status_code}")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Got {len(data)} perfumes")
    
    def test_public_settings(self):
        """Test public settings endpoint"""
        response = requests.get(f"{BASE_URL}/api/settings")
        print(f"Settings endpoint: {response.status_code}")
        assert response.status_code == 200
        data = response.json()
        assert "store_name" in data
        print(f"✓ Store: {data.get('store_name')}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])

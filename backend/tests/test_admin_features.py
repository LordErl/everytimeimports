"""
Test suite for Admin Features:
- Dashboard de Analytics (/api/admin/analytics/dashboard)
- Carrinhos Abandonados (/api/admin/abandoned-carts/stats)
- Campanhas de Email (/api/admin/campaigns)
- Relatorios (/api/admin/reports/sales, /api/admin/reports/leads)
- Fidelidade (/api/admin/loyalty/levels)
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestHealthCheck:
    """Basic API health check"""
    
    def test_api_health(self):
        """Verify API is healthy and database is connected"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert data["database"] == "connected"
        print("✓ API health check passed - database connected")


class TestAdminAuth:
    """Admin authentication tests"""
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(
            f"{BASE_URL}/api/admin/auth/login",
            json={
                "email": "admin@importseverytime.com",
                "password": "admin123456"
            }
        )
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        data = response.json()
        assert "token" in data
        print(f"✓ Admin login successful")
        return data["token"]
    
    def test_admin_login(self, admin_token):
        """Test admin can login with provided credentials"""
        assert admin_token is not None
        assert len(admin_token) > 0
        print("✓ Admin token acquired")


class TestAnalyticsDashboard:
    """Analytics Dashboard API tests"""
    
    @pytest.fixture(scope="class")
    def admin_session(self):
        """Get authenticated admin session"""
        session = requests.Session()
        response = session.post(
            f"{BASE_URL}/api/admin/auth/login",
            json={
                "email": "admin@importseverytime.com",
                "password": "admin123456"
            }
        )
        if response.status_code == 200:
            token = response.json().get("token")
            session.headers.update({"Authorization": f"Bearer {token}"})
            return session
        pytest.skip("Admin login failed")
    
    def test_analytics_dashboard_month(self, admin_session):
        """Test analytics dashboard API for month period"""
        response = admin_session.get(f"{BASE_URL}/api/admin/analytics/dashboard?period=month")
        assert response.status_code == 200, f"Analytics dashboard failed: {response.text}"
        data = response.json()
        
        # Verify expected fields are present
        assert "sales" in data or data.get("sales") is not None or "marketing" in data
        print(f"✓ Analytics dashboard (month) returned data")
    
    def test_analytics_dashboard_week(self, admin_session):
        """Test analytics dashboard for week period"""
        response = admin_session.get(f"{BASE_URL}/api/admin/analytics/dashboard?period=week")
        assert response.status_code == 200
        print("✓ Analytics dashboard (week) working")
    
    def test_analytics_dashboard_year(self, admin_session):
        """Test analytics dashboard for year period"""
        response = admin_session.get(f"{BASE_URL}/api/admin/analytics/dashboard?period=year")
        assert response.status_code == 200
        print("✓ Analytics dashboard (year) working")


class TestAbandonedCarts:
    """Abandoned Carts API tests"""
    
    @pytest.fixture(scope="class")
    def admin_session(self):
        """Get authenticated admin session"""
        session = requests.Session()
        response = session.post(
            f"{BASE_URL}/api/admin/auth/login",
            json={
                "email": "admin@importseverytime.com",
                "password": "admin123456"
            }
        )
        if response.status_code == 200:
            token = response.json().get("token")
            session.headers.update({"Authorization": f"Bearer {token}"})
            return session
        pytest.skip("Admin login failed")
    
    def test_abandonment_stats(self, admin_session):
        """Test abandoned carts stats API"""
        response = admin_session.get(f"{BASE_URL}/api/admin/abandoned-carts/stats")
        assert response.status_code == 200, f"Abandonment stats failed: {response.text}"
        data = response.json()
        
        # Verify expected fields
        assert "total_abandoned" in data
        assert "settings" in data
        print(f"✓ Abandonment stats returned: {data.get('total_abandoned', 0)} abandoned carts")
    
    def test_abandoned_carts_list(self, admin_session):
        """Test abandoned carts list endpoint"""
        response = admin_session.get(f"{BASE_URL}/api/admin/abandoned-carts")
        assert response.status_code == 200, f"Abandoned carts list failed: {response.text}"
        data = response.json()
        
        # Should return paginated result
        assert "items" in data or isinstance(data, list)
        print(f"✓ Abandoned carts list returned successfully")
    
    def test_abandoned_carts_with_filters(self, admin_session):
        """Test abandoned carts with filter parameters"""
        response = admin_session.get(f"{BASE_URL}/api/admin/abandoned-carts?status=not_notified&limit=10")
        assert response.status_code == 200
        print("✓ Abandoned carts with filters working")


class TestCampaigns:
    """Email Campaigns API tests"""
    
    @pytest.fixture(scope="class")
    def admin_session(self):
        """Get authenticated admin session"""
        session = requests.Session()
        response = session.post(
            f"{BASE_URL}/api/admin/auth/login",
            json={
                "email": "admin@importseverytime.com",
                "password": "admin123456"
            }
        )
        if response.status_code == 200:
            token = response.json().get("token")
            session.headers.update({"Authorization": f"Bearer {token}"})
            return session
        pytest.skip("Admin login failed")
    
    def test_campaigns_list(self, admin_session):
        """Test campaigns list endpoint"""
        response = admin_session.get(f"{BASE_URL}/api/admin/campaigns")
        assert response.status_code == 200, f"Campaigns list failed: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Campaigns list returned {len(data)} campaigns")
    
    def test_create_campaign(self, admin_session):
        """Test creating a new campaign"""
        campaign_data = {
            "name": "TEST_Campaign_" + str(int(__import__('time').time())),
            "subject": "Test Campaign Subject",
            "html_content": "<h1>Test Campaign</h1><p>This is a test campaign</p>",
            "target_audience": "all"
        }
        
        response = admin_session.post(f"{BASE_URL}/api/admin/campaigns", json=campaign_data)
        assert response.status_code == 200, f"Create campaign failed: {response.text}"
        data = response.json()
        assert "id" in data
        assert data["name"] == campaign_data["name"]
        print(f"✓ Campaign created successfully: {data['id']}")
        return data


class TestReports:
    """Reports API tests"""
    
    @pytest.fixture(scope="class")
    def admin_session(self):
        """Get authenticated admin session"""
        session = requests.Session()
        response = session.post(
            f"{BASE_URL}/api/admin/auth/login",
            json={
                "email": "admin@importseverytime.com",
                "password": "admin123456"
            }
        )
        if response.status_code == 200:
            token = response.json().get("token")
            session.headers.update({"Authorization": f"Bearer {token}"})
            return session
        pytest.skip("Admin login failed")
    
    def test_sales_report(self, admin_session):
        """Test sales report API"""
        response = admin_session.get(f"{BASE_URL}/api/admin/reports/sales?period=month")
        assert response.status_code == 200, f"Sales report failed: {response.text}"
        data = response.json()
        
        # Verify expected structure
        assert "summary" in data
        assert "total_revenue" in data["summary"]
        assert "total_orders" in data["summary"]
        print(f"✓ Sales report: revenue={data['summary']['total_revenue']}, orders={data['summary']['total_orders']}")
    
    def test_leads_report(self, admin_session):
        """Test leads report API"""
        response = admin_session.get(f"{BASE_URL}/api/admin/reports/leads?period=month")
        assert response.status_code == 200, f"Leads report failed: {response.text}"
        data = response.json()
        
        # Verify expected structure
        assert "summary" in data
        assert "total_leads" in data["summary"]
        print(f"✓ Leads report: total_leads={data['summary']['total_leads']}")
    
    def test_reports_different_periods(self, admin_session):
        """Test reports with different period parameters"""
        periods = ["day", "week", "month", "quarter", "year"]
        
        for period in periods:
            response = admin_session.get(f"{BASE_URL}/api/admin/reports/sales?period={period}")
            assert response.status_code == 200, f"Sales report failed for period {period}"
        
        print(f"✓ Sales reports working for all periods: {periods}")


class TestLoyalty:
    """Loyalty Program API tests"""
    
    @pytest.fixture(scope="class")
    def admin_session(self):
        """Get authenticated admin session"""
        session = requests.Session()
        response = session.post(
            f"{BASE_URL}/api/admin/auth/login",
            json={
                "email": "admin@importseverytime.com",
                "password": "admin123456"
            }
        )
        if response.status_code == 200:
            token = response.json().get("token")
            session.headers.update({"Authorization": f"Bearer {token}"})
            return session
        pytest.skip("Admin login failed")
    
    def test_loyalty_levels_list(self, admin_session):
        """Test loyalty levels list endpoint"""
        response = admin_session.get(f"{BASE_URL}/api/admin/loyalty/levels")
        assert response.status_code == 200, f"Loyalty levels failed: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Loyalty levels: {len(data)} levels configured")
        
        # Print level details
        for level in data:
            print(f"  - {level.get('name', 'N/A')}: min_points={level.get('min_points', 0)}, discount={level.get('discount_percentage', 0)}%")
    
    def test_users_list_with_loyalty(self, admin_session):
        """Test users list includes loyalty info"""
        response = admin_session.get(f"{BASE_URL}/api/admin/users?limit=10")
        assert response.status_code == 200, f"Users list failed: {response.text}"
        data = response.json()
        
        if len(data) > 0:
            user = data[0]
            assert "loyalty_level" in user or "loyalty_points" in user
            print(f"✓ Users list includes loyalty data")
        else:
            print("✓ Users list endpoint working (no users yet)")


class TestDashboardStats:
    """Dashboard Stats API tests"""
    
    @pytest.fixture(scope="class")
    def admin_session(self):
        """Get authenticated admin session"""
        session = requests.Session()
        response = session.post(
            f"{BASE_URL}/api/admin/auth/login",
            json={
                "email": "admin@importseverytime.com",
                "password": "admin123456"
            }
        )
        if response.status_code == 200:
            token = response.json().get("token")
            session.headers.update({"Authorization": f"Bearer {token}"})
            return session
        pytest.skip("Admin login failed")
    
    def test_dashboard_stats(self, admin_session):
        """Test main dashboard stats endpoint"""
        response = admin_session.get(f"{BASE_URL}/api/admin/dashboard/stats")
        assert response.status_code == 200, f"Dashboard stats failed: {response.text}"
        data = response.json()
        
        # Verify expected structure
        assert "totals" in data
        assert "pending" in data
        assert "alerts" in data
        
        print(f"✓ Dashboard stats:")
        print(f"  - Perfumes: {data['totals'].get('perfumes', 0)}")
        print(f"  - Leads: {data['totals'].get('leads', 0)}")
        print(f"  - Orders: {data['totals'].get('orders', 0)}")
        print(f"  - Revenue: R$ {data['totals'].get('revenue', 0)}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])

import requests
import json

def test_rating_system():
    """Test the new rating system features"""
    base_url = "https://luxury-perfume-admin.preview.emergentagent.com"
    perfume_id = "d37e800d-cece-46e3-ac74-95cf813f9394"  # Sample perfume ID
    
    print("🔍 Testing Rating System Features...")
    
    # Test 1: Get perfume ratings
    print("\n1. Testing Get Perfume Ratings...")
    try:
        response = requests.get(f"{base_url}/api/perfumes/{perfume_id}/ratings")
        if response.status_code == 200:
            ratings = response.json()
            print("✅ Get ratings successful")
            print(f"   Total votes: {ratings.get('total_votes', 0)}")
            print(f"   Average score: {ratings.get('average_score', 0)}")
            print(f"   User ratings: {ratings.get('user_ratings', {})}")
            print(f"   When to use: {ratings.get('when_to_use', {})}")
        else:
            print(f"❌ Get ratings failed: {response.status_code}")
    except Exception as e:
        print(f"❌ Get ratings error: {str(e)}")
    
    # Test 2: Vote with rating type only
    print("\n2. Testing Vote - Rating Only...")
    vote_data = {
        "rating_type": "love"
    }
    
    try:
        response = requests.post(f"{base_url}/api/perfumes/{perfume_id}/ratings", json=vote_data)
        if response.status_code == 200:
            print("✅ Rating vote successful")
        else:
            print(f"❌ Rating vote failed: {response.status_code} - {response.text}")
    except Exception as e:
        print(f"❌ Rating vote error: {str(e)}")
    
    # Test 3: Vote with rating type and when to use
    print("\n3. Testing Vote - Rating + When to Use...")
    vote_data = {
        "rating_type": "like",
        "when_to_use": ["winter", "night"]
    }
    
    try:
        response = requests.post(f"{base_url}/api/perfumes/{perfume_id}/ratings", json=vote_data)
        if response.status_code == 200:
            print("✅ Full vote (rating + when to use) successful")
        else:
            print(f"❌ Full vote failed: {response.status_code} - {response.text}")
    except Exception as e:
        print(f"❌ Full vote error: {str(e)}")
    
    # Test 4: Test different rating types
    print("\n4. Testing Different Rating Types...")
    rating_types = ["amo", "gosto", "ok", "dislike", "hate"]  # Portuguese equivalents
    
    for rating in rating_types:
        vote_data = {
            "rating_type": rating,
            "when_to_use": ["day"]
        }
        
        try:
            response = requests.post(f"{base_url}/api/perfumes/{perfume_id}/ratings", json=vote_data)
            if response.status_code == 200:
                print(f"✅ {rating.capitalize()} vote successful")
            else:
                print(f"❌ {rating.capitalize()} vote failed: {response.status_code}")
        except Exception as e:
            print(f"❌ {rating.capitalize()} vote error: {str(e)}")
    
    # Test 5: Get updated ratings
    print("\n5. Testing Updated Ratings...")
    try:
        response = requests.get(f"{base_url}/api/perfumes/{perfume_id}/ratings")
        if response.status_code == 200:
            ratings = response.json()
            print("✅ Updated ratings retrieved")
            print(f"   Total votes: {ratings.get('total_votes', 0)}")
            print(f"   Average score: {ratings.get('average_score', 0)}")
            
            user_ratings = ratings.get('user_ratings', {})
            for rating_type, count in user_ratings.items():
                if count > 0:
                    print(f"   {rating_type}: {count}")
                    
            when_to_use = ratings.get('when_to_use', {})
            for when, count in when_to_use.items():
                if count > 0:
                    print(f"   {when}: {count}")
        else:
            print(f"❌ Updated ratings failed: {response.status_code}")
    except Exception as e:
        print(f"❌ Updated ratings error: {str(e)}")
    
    # Test 6: Check if perfume exists and has accords
    print("\n6. Testing Perfume Data (Accords)...")
    try:
        response = requests.get(f"{base_url}/api/perfumes/{perfume_id}")
        if response.status_code == 200:
            perfume = response.json()
            print("✅ Perfume data retrieved")
            print(f"   Name: {perfume.get('name', 'N/A')}")
            print(f"   Brand: {perfume.get('brand', 'N/A')}")
            
            accords = perfume.get('accords', [])
            print(f"   Accords count: {len(accords)}")
            if accords:
                for accord in accords[:3]:  # Show first 3
                    print(f"     - {accord.get('name', 'N/A')}: {accord.get('percentage', 0)}% (color: {accord.get('color', 'N/A')})")
        else:
            print(f"❌ Perfume data failed: {response.status_code}")
    except Exception as e:
        print(f"❌ Perfume data error: {str(e)}")

if __name__ == "__main__":
    test_rating_system()
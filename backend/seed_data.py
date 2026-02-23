import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import os
from dotenv import load_dotenv
from pathlib import Path
import uuid
from datetime import datetime, timezone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Cores para acordes (estilo Fragrantica)
ACCORD_COLORS = {
    "doce": "#EF4444",           # vermelho
    "especiado quente": "#DC2626", # vermelho escuro
    "baunilha": "#FEF9C3",       # creme
    "canela": "#EA580C",         # laranja
    "floral branco": "#E0F2FE",  # azul claro
    "atalcado": "#F5F5DC",       # bege
    "cítrico": "#FDE047",        # amarelo
    "aromático": "#5EEAD4",      # teal
    "almiscarado": "#E9D5FF",    # lavanda
    "âmbar": "#D2691E",          # marrom
    "amadeirado": "#A3E635",     # verde lima
    "fresco": "#67E8F9",         # ciano
    "floral": "#F9A8D4",         # rosa
    "oriental": "#FB923C",       # laranja
    "gourmand": "#FCD34D",       # amarelo ouro
    "oud": "#7C3AED",            # roxo
    "rosado": "#FDA4AF",         # rosa claro
    "aquático": "#38BDF8",       # azul
    "verde": "#22C55E",          # verde
    "terroso": "#A16207",        # marrom
    "frutado": "#F97316",        # laranja brilhante
    "couro": "#713F12",          # marrom escuro
    "incensado": "#9333EA",      # púrpura
    "neroli": "#FDE68A",         # amarelo claro
    "quente": "#EF4444",         # vermelho
}

SAMPLE_PERFUMES = [
    {
        "id": str(uuid.uuid4()),
        "name": "Bleu de Luxe",
        "brand": "French Avenue",
        "description": "Uma fragrância masculina sofisticada que combina notas cítricas frescas com um fundo amadeirado sedutor. Perfeito para o homem moderno e confiante que aprecia a elegância atemporal.",
        "price": 289.90,
        "original_price": 359.90,
        "volume_ml": 100,
        "gender": "masculine",
        "olfactory_family": "woody",
        "pyramid": {
            "top_notes": [
                {"name": "Bergamota"},
                {"name": "Limão Siciliano"},
                {"name": "Hortelã"}
            ],
            "heart_notes": [
                {"name": "Jasmim"},
                {"name": "Pimenta Rosa"},
                {"name": "Gerânio"}
            ],
            "base_notes": [
                {"name": "Cedro"},
                {"name": "Sândalo"},
                {"name": "Almíscar Branco"}
            ]
        },
        "accords": [
            {"name": "amadeirado", "percentage": 85, "color": "#A3E635"},
            {"name": "fresco", "percentage": 75, "color": "#67E8F9"},
            {"name": "cítrico", "percentage": 70, "color": "#FDE047"},
            {"name": "aromático", "percentage": 55, "color": "#5EEAD4"},
            {"name": "almiscarado", "percentage": 45, "color": "#E9D5FF"}
        ],
        "images": [
            "https://images.pexels.com/photos/755992/pexels-photo-755992.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
        ],
        "stock": 15,
        "is_featured": True,
        "is_promotion": True,
        "launch_year": 2024,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    },
    {
        "id": str(uuid.uuid4()),
        "name": "Rose Absolute",
        "brand": "Maison Parfum",
        "description": "Uma fragrância floral feminina requintada que captura a essência da rosa Damascena em toda sua glória. Delicada mas marcante, ideal para mulheres que celebram sua feminilidade.",
        "price": 449.90,
        "original_price": None,
        "volume_ml": 75,
        "gender": "feminine",
        "olfactory_family": "floral",
        "pyramid": {
            "top_notes": [
                {"name": "Rosa Damascena"},
                {"name": "Pêra"},
                {"name": "Bergamota"}
            ],
            "heart_notes": [
                {"name": "Rosa Centifolia"},
                {"name": "Peônia"},
                {"name": "Magnólia"}
            ],
            "base_notes": [
                {"name": "Almíscar"},
                {"name": "Patchouli"},
                {"name": "Âmbar"}
            ]
        },
        "accords": [
            {"name": "floral", "percentage": 95, "color": "#F9A8D4"},
            {"name": "rosado", "percentage": 90, "color": "#FDA4AF"},
            {"name": "doce", "percentage": 50, "color": "#EF4444"},
            {"name": "almiscarado", "percentage": 40, "color": "#E9D5FF"},
            {"name": "atalcado", "percentage": 35, "color": "#F5F5DC"}
        ],
        "images": [
            "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&q=80"
        ],
        "stock": 8,
        "is_featured": True,
        "is_promotion": False,
        "launch_year": 2023,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    },
    {
        "id": str(uuid.uuid4()),
        "name": "Oud Royal",
        "brand": "Arabian Essence",
        "description": "Uma fragrância oriental intensa e luxuosa com o precioso oud como protagonista. Para aqueles que apreciam a opulência e o mistério das fragrâncias do Oriente Médio.",
        "price": 699.90,
        "original_price": 799.90,
        "volume_ml": 100,
        "gender": "unisex",
        "olfactory_family": "oriental",
        "pyramid": {
            "top_notes": [
                {"name": "Açafrão"},
                {"name": "Cardamomo"},
                {"name": "Canela"}
            ],
            "heart_notes": [
                {"name": "Oud"},
                {"name": "Rosa de Taif"},
                {"name": "Incenso"}
            ],
            "base_notes": [
                {"name": "Oud Cambojano"},
                {"name": "Âmbar Cinza"},
                {"name": "Baunilha"}
            ]
        },
        "accords": [
            {"name": "oud", "percentage": 90, "color": "#7C3AED"},
            {"name": "especiado quente", "percentage": 85, "color": "#DC2626"},
            {"name": "oriental", "percentage": 80, "color": "#FB923C"},
            {"name": "rosado", "percentage": 50, "color": "#FDA4AF"},
            {"name": "incensado", "percentage": 45, "color": "#9333EA"},
            {"name": "baunilha", "percentage": 40, "color": "#FEF9C3"}
        ],
        "images": [
            "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&q=80"
        ],
        "stock": 5,
        "is_featured": True,
        "is_promotion": True,
        "launch_year": 2024,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    },
    {
        "id": str(uuid.uuid4()),
        "name": "Acqua Fresca",
        "brand": "Italian Scents",
        "description": "Uma fragrância aquática revigorante que evoca a brisa do Mediterrâneo. Fresca, limpa e energizante - perfeita para os dias quentes de verão.",
        "price": 199.90,
        "original_price": None,
        "volume_ml": 100,
        "gender": "masculine",
        "olfactory_family": "fresh",
        "pyramid": {
            "top_notes": [
                {"name": "Notas Marinhas"},
                {"name": "Limão"},
                {"name": "Toranja"}
            ],
            "heart_notes": [
                {"name": "Alecrim"},
                {"name": "Lavanda"},
                {"name": "Gerânio"}
            ],
            "base_notes": [
                {"name": "Musgo de Carvalho"},
                {"name": "Almíscar"},
                {"name": "Cedro"}
            ]
        },
        "accords": [
            {"name": "aquático", "percentage": 85, "color": "#38BDF8"},
            {"name": "fresco", "percentage": 80, "color": "#67E8F9"},
            {"name": "cítrico", "percentage": 75, "color": "#FDE047"},
            {"name": "aromático", "percentage": 55, "color": "#5EEAD4"},
            {"name": "verde", "percentage": 40, "color": "#22C55E"}
        ],
        "images": [
            "https://images.pexels.com/photos/14466498/pexels-photo-14466498.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
        ],
        "stock": 20,
        "is_featured": False,
        "is_promotion": False,
        "launch_year": 2022,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    },
    {
        "id": str(uuid.uuid4()),
        "name": "Vanille Exquise",
        "brand": "Gourmand Paris",
        "description": "Uma fragrância gourmand irresistível centrada na baunilha de Madagascar. Doce, quente e envolvente - como um abraço aconchegante em um dia frio.",
        "price": 349.90,
        "original_price": 399.90,
        "volume_ml": 50,
        "gender": "feminine",
        "olfactory_family": "gourmand",
        "pyramid": {
            "top_notes": [
                {"name": "Flor de Laranjeira"},
                {"name": "Bergamota"},
                {"name": "Amêndoa"}
            ],
            "heart_notes": [
                {"name": "Baunilha de Madagascar"},
                {"name": "Pralinê"},
                {"name": "Café"}
            ],
            "base_notes": [
                {"name": "Baunilha Bourbon"},
                {"name": "Sândalo"},
                {"name": "Caramelo"}
            ]
        },
        "accords": [
            {"name": "baunilha", "percentage": 95, "color": "#FEF9C3"},
            {"name": "doce", "percentage": 90, "color": "#EF4444"},
            {"name": "gourmand", "percentage": 85, "color": "#FCD34D"},
            {"name": "quente", "percentage": 60, "color": "#EF4444"},
            {"name": "atalcado", "percentage": 40, "color": "#F5F5DC"},
            {"name": "canela", "percentage": 35, "color": "#EA580C"}
        ],
        "images": [
            "https://images.unsplash.com/photo-1588514912909-3b3b5c8a5a41?auto=format&fit=crop&q=80"
        ],
        "stock": 12,
        "is_featured": True,
        "is_promotion": True,
        "launch_year": 2024,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    },
    {
        "id": str(uuid.uuid4()),
        "name": "Neroli Portofino",
        "brand": "Mediterranean Dreams",
        "description": "Uma fragrância cítrica sofisticada inspirada na Riviera Italiana. Elegante e luminosa, perfeita para quem busca frescor com sofisticação.",
        "price": 529.90,
        "original_price": None,
        "volume_ml": 100,
        "gender": "unisex",
        "olfactory_family": "citrus",
        "pyramid": {
            "top_notes": [
                {"name": "Neroli"},
                {"name": "Bergamota"},
                {"name": "Mandarina"}
            ],
            "heart_notes": [
                {"name": "Flor de Laranjeira"},
                {"name": "Jasmim"},
                {"name": "Néroli Tunisiano"}
            ],
            "base_notes": [
                {"name": "Âmbar"},
                {"name": "Almíscar"},
                {"name": "Madeira de Carvalho"}
            ]
        },
        "accords": [
            {"name": "cítrico", "percentage": 90, "color": "#FDE047"},
            {"name": "neroli", "percentage": 85, "color": "#FDE68A"},
            {"name": "fresco", "percentage": 75, "color": "#67E8F9"},
            {"name": "floral branco", "percentage": 60, "color": "#E0F2FE"},
            {"name": "almiscarado", "percentage": 40, "color": "#E9D5FF"}
        ],
        "images": [
            "https://images.unsplash.com/photo-1590736704728-f4730bb30770?auto=format&fit=crop&q=80"
        ],
        "stock": 7,
        "is_featured": False,
        "is_promotion": False,
        "launch_year": 2023,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
]

# Sample ratings for perfumes
async def create_sample_ratings():
    for perfume in SAMPLE_PERFUMES:
        ratings = {
            "perfume_id": perfume["id"],
            "user_ratings": {
                "love": 64 + hash(perfume["name"]) % 50,
                "like": 18 + hash(perfume["brand"]) % 20,
                "ok": 5 + hash(perfume["description"][:10]) % 10,
                "dislike": 3 + hash(perfume["name"][:3]) % 5,
                "hate": 2 + hash(perfume["brand"][:2]) % 3
            },
            "when_to_use": {
                "winter": 70 + hash(perfume["name"]) % 30,
                "spring": 19 + hash(perfume["brand"]) % 20,
                "summer": 5 + hash(perfume["description"][:5]) % 10,
                "autumn": 59 + hash(perfume["name"][:4]) % 20,
                "day": 29 + hash(perfume["brand"][:3]) % 15,
                "night": 58 + hash(perfume["description"][:8]) % 25
            },
            "average_score": round(4.0 + (hash(perfume["name"]) % 100) / 100, 2),
            "total_votes": 90 + hash(perfume["name"]) % 100
        }
        await db.ratings.update_one(
            {"perfume_id": perfume["id"]},
            {"$set": ratings},
            upsert=True
        )

async def seed_database():
    # Clear existing data
    await db.perfumes.delete_many({})
    await db.ratings.delete_many({})
    
    # Insert sample perfumes
    result = await db.perfumes.insert_many(SAMPLE_PERFUMES)
    print(f"Inserted {len(result.inserted_ids)} perfumes")
    
    # Create sample ratings
    await create_sample_ratings()
    print("Created sample ratings")
    
    # Create default settings if not exists
    existing_settings = await db.settings.find_one({"id": "global_settings"})
    if not existing_settings:
        await db.settings.insert_one({
            "id": "global_settings",
            "whatsapp_number": "5563991338936",
            "store_name": "Imports Every Time",
            "store_email": "contato@importseverytime.com",
            "currency": "BRL",
            "waha_webhook_url": None
        })
        print("Created default settings")
    
    print("Database seeded successfully!")

if __name__ == "__main__":
    asyncio.run(seed_database())

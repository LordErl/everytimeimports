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
            {"name": "Amadeirado", "percentage": 85},
            {"name": "Fresco", "percentage": 75},
            {"name": "Cítrico", "percentage": 70},
            {"name": "Especiado", "percentage": 45}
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
            {"name": "Floral", "percentage": 95},
            {"name": "Rosado", "percentage": 90},
            {"name": "Doce", "percentage": 50},
            {"name": "Almiscarado", "percentage": 40}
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
            {"name": "Oud", "percentage": 90},
            {"name": "Oriental", "percentage": 85},
            {"name": "Especiado", "percentage": 75},
            {"name": "Rosado", "percentage": 50}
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
            {"name": "Aquático", "percentage": 85},
            {"name": "Fresco", "percentage": 80},
            {"name": "Cítrico", "percentage": 75},
            {"name": "Aromático", "percentage": 45}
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
            {"name": "Baunilha", "percentage": 95},
            {"name": "Doce", "percentage": 90},
            {"name": "Gourmand", "percentage": 85},
            {"name": "Quente", "percentage": 60}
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
            {"name": "Cítrico", "percentage": 90},
            {"name": "Neroli", "percentage": 85},
            {"name": "Floral Branco", "percentage": 60},
            {"name": "Fresco", "percentage": 75}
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

async def seed_database():
    # Clear existing perfumes
    await db.perfumes.delete_many({})
    
    # Insert sample perfumes
    result = await db.perfumes.insert_many(SAMPLE_PERFUMES)
    print(f"Inserted {len(result.inserted_ids)} perfumes")
    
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

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { ProductCard } from '../components/custom/ProductCard';
import { perfumeApi, promotionApi } from '../lib/api';
import { ArrowRight, Sparkles, GitCompare } from 'lucide-react';

const LOGO_URL = "https://customer-assets.emergentagent.com/job_luxury-fragrances-6/artifacts/a5jto6eo_ICONE.webp";

const HeroSection = () => (
  <section className="relative min-h-screen flex items-center overflow-hidden" data-testid="hero-section">
    {/* Background Image */}
    <div className="absolute inset-0 z-0">
      <img
        src="https://images.pexels.com/photos/4483620/pexels-photo-4483620.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=1080&w=1920"
        alt="Luxury perfume"
        className="w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-black/60" />
    </div>
    
    {/* Content Container - Centralizado verticalmente */}
    <div className="relative z-10 w-full max-w-[1400px] mx-auto px-6 md:px-12 lg:px-20 py-8 md:py-10">
      {/* Logo - Tamanho menor para garantir espaço */}
      <div className="mb-3">
        <img 
          src={LOGO_URL} 
          alt="IE" 
          className="w-40 h-40 sm:w-48 sm:h-48 md:w-56 md:h-56 lg:w-64 lg:h-64"
          style={{ filter: 'drop-shadow(0 20px 40px rgba(212, 175, 55, 0.4))' }}
        />
      </div>
      
      {/* Text Content - Compacto */}
      <div className="max-w-2xl">
        <p className="text-[10px] sm:text-xs uppercase tracking-[0.3em] text-[#d4af37] mb-1">
          Coleção Exclusiva
        </p>
        <h1 className="font-serif text-xl sm:text-2xl md:text-3xl lg:text-4xl text-white mb-2 leading-tight">
          A Arte da Perfumaria de Luxo
        </h1>
        
        {/* Guerlain Quote - Compacto */}
        <div className="border-l-2 border-[#d4af37] pl-3 mb-4">
          <p className="text-white/90 italic text-sm sm:text-base mb-0.5">
            "Perfume é a forma mais intensa de memória."
          </p>
          <p className="text-[#d4af37] text-[10px] sm:text-xs">
            – Jean Paul Guerlain
          </p>
        </div>
        
        {/* Buttons - Sempre visíveis */}
        <div className="flex flex-col sm:flex-row gap-2">
          <Button 
            asChild 
            className="bg-[#d4af37] text-zinc-900 hover:bg-[#c9a42f] rounded-none h-10 px-6 text-xs uppercase tracking-wider font-medium"
            data-testid="explore-collection-btn"
          >
            <Link to="/catalogo">Explorar Coleção</Link>
          </Button>
          <Button 
            asChild 
            variant="outline"
            className="border-white text-white hover:bg-white/10 rounded-none h-10 px-6 text-xs uppercase tracking-wider"
            data-testid="compare-fragrances-btn"
          >
            <Link to="/comparar">
              <GitCompare className="w-3.5 h-3.5 mr-2" />
              Comparar Fragrâncias
            </Link>
          </Button>
        </div>
      </div>
    </div>
  </section>
);

const FeaturedSection = ({ perfumes }) => (
  <section className="py-24 md:py-32 bg-white" data-testid="featured-section">
    <div className="max-w-[1600px] mx-auto px-6 md:px-12">
      <div className="text-center mb-16">
        <img src={LOGO_URL} alt="IE" className="w-20 h-20 mx-auto mb-4" />
        <p className="text-xs uppercase tracking-[0.2em] text-[#d4af37] mb-3">
          Seleção Especial
        </p>
        <h2 className="font-serif text-3xl md:text-4xl">Em Destaque</h2>
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
        {perfumes.slice(0, 4).map(perfume => (
          <ProductCard key={perfume.id} perfume={perfume} />
        ))}
      </div>

      <div className="text-center mt-12">
        <Button 
          asChild 
          variant="outline"
          className="rounded-none h-12 px-8 text-sm uppercase tracking-wider border-zinc-900 hover:bg-zinc-900 hover:text-white"
        >
          <Link to="/catalogo?is_featured=true">
            Ver Todos os Destaques
            <ArrowRight className="w-4 h-4 ml-2" />
          </Link>
        </Button>
      </div>
    </div>
  </section>
);

const CategoriesSection = () => (
  <section className="py-24 md:py-32 bg-zinc-50" data-testid="categories-section">
    <div className="max-w-[1600px] mx-auto px-6 md:px-12">
      <div className="text-center mb-16">
        <h2 className="font-serif text-3xl md:text-4xl">Explore por Categoria</h2>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Feminino */}
        <Link 
          to="/catalogo?gender=feminine"
          className="group relative aspect-[4/3] overflow-hidden"
          data-testid="category-feminine"
        >
          <img
            src="https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&q=80"
            alt="Perfumes Femininos"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-colors" />
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
            <p className="text-xs uppercase tracking-[0.2em] mb-2">Coleção</p>
            <h3 className="font-serif text-3xl md:text-4xl">Feminino</h3>
          </div>
        </Link>

        {/* Masculino */}
        <Link 
          to="/catalogo?gender=masculine"
          className="group relative aspect-[4/3] overflow-hidden"
          data-testid="category-masculine"
        >
          <img
            src="https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&q=80"
            alt="Perfumes Masculinos"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-colors" />
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
            <p className="text-xs uppercase tracking-[0.2em] mb-2">Coleção</p>
            <h3 className="font-serif text-3xl md:text-4xl">Masculino</h3>
          </div>
        </Link>
      </div>
    </div>
  </section>
);

const PromotionBanner = ({ promotion }) => {
  if (!promotion) return null;

  return (
    <section className="py-16 bg-zinc-900" data-testid="promotion-banner">
      <div className="max-w-[1600px] mx-auto px-6 md:px-12 text-center">
        <Sparkles className="w-8 h-8 text-[#d4af37] mx-auto mb-4" />
        <h2 className="font-serif text-2xl md:text-3xl text-white mb-2">
          {promotion.name}
        </h2>
        <p className="text-zinc-400 mb-6">{promotion.description}</p>
        <Button 
          asChild 
          className="bg-[#d4af37] hover:bg-[#b8962f] text-white rounded-none h-12 px-8 text-sm uppercase tracking-wider"
        >
          <Link to="/catalogo?is_promotion=true">
            Aproveitar Agora - Até {promotion.discount_percentage}% OFF
          </Link>
        </Button>
      </div>
    </section>
  );
};

const AboutSection = () => (
  <section className="py-24 md:py-32" data-testid="about-section">
    <div className="max-w-[1600px] mx-auto px-6 md:px-12">
      <div className="grid md:grid-cols-2 gap-12 items-center">
        <div>
          <img
            src="https://images.pexels.com/photos/14466498/pexels-photo-14466498.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
            alt="Nossa história"
            className="w-full aspect-[4/5] object-cover"
          />
        </div>
        <div className="max-w-lg">
          <p className="text-xs uppercase tracking-[0.2em] text-[#d4af37] mb-3">
            Nossa Essência
          </p>
          <h2 className="font-serif text-3xl md:text-4xl mb-6">
            Curadoria de Fragrâncias Exclusivas
          </h2>
          <p className="text-zinc-600 leading-relaxed mb-6">
            Na Imports Every Time, selecionamos as mais refinadas fragrâncias do mundo 
            para oferecer uma experiência olfativa única. Cada perfume em nossa coleção 
            é escolhido por sua qualidade excepcional, originalidade e capacidade de 
            evocar emoções.
          </p>
          <p className="text-zinc-600 leading-relaxed mb-8">
            Trabalhamos diretamente com as melhores casas de perfumaria para trazer 
            até você criações que contam histórias e marcam momentos.
          </p>
          <Button 
            asChild 
            variant="outline"
            className="rounded-none h-12 px-8 text-sm uppercase tracking-wider"
          >
            <Link to="/catalogo">
              Descobrir Coleção
            </Link>
          </Button>
        </div>
      </div>
    </div>
  </section>
);

export const HomePage = () => {
  const [featuredPerfumes, setFeaturedPerfumes] = useState([]);
  const [activePromotion, setActivePromotion] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [featuredRes, promoRes] = await Promise.all([
          perfumeApi.getFeatured(),
          promotionApi.getActive()
        ]);
        setFeaturedPerfumes(featuredRes.data);
        if (promoRes.data.length > 0) {
          setActivePromotion(promoRes.data[0]);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <main data-testid="home-page">
      <HeroSection />
      {activePromotion && <PromotionBanner promotion={activePromotion} />}
      {featuredPerfumes.length > 0 && <FeaturedSection perfumes={featuredPerfumes} />}
      <CategoriesSection />
      <AboutSection />
    </main>
  );
};

export default HomePage;

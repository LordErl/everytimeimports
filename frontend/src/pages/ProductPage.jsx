import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { perfumeApi, leadApi } from '../lib/api';
import { useApp } from '../context/AppContext';
import { OlfactoryPyramid } from '../components/custom/OlfactoryPyramid';
import { AccordsList } from '../components/custom/AccordBar';
import { Button } from '../components/ui/button';
import { ShoppingBag, Heart, Share2, ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react';

export const ProductPage = () => {
  const { id } = useParams();
  const { addToCart, lead, settings } = useApp();
  const [perfume, setPerfume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);

  useEffect(() => {
    const fetchPerfume = async () => {
      setLoading(true);
      try {
        const res = await perfumeApi.getById(id);
        setPerfume(res.data);
        
        // Track product view
        if (lead?.id) {
          await leadApi.trackView(lead.id, id);
        }
      } catch (error) {
        console.error('Error fetching perfume:', error);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchPerfume();
    }
  }, [id, lead?.id]);

  if (loading) {
    return (
      <main className="pt-20 md:pt-24 min-h-screen">
        <div className="max-w-[1600px] mx-auto px-6 md:px-12 py-12">
          <div className="grid md:grid-cols-2 gap-12 animate-pulse">
            <div className="aspect-square bg-zinc-100" />
            <div className="space-y-4">
              <div className="h-4 bg-zinc-100 w-1/4" />
              <div className="h-8 bg-zinc-100 w-3/4" />
              <div className="h-6 bg-zinc-100 w-1/3" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!perfume) {
    return (
      <main className="pt-20 md:pt-24 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="font-serif text-2xl mb-4">Produto não encontrado</h1>
          <Button asChild variant="outline" className="rounded-none">
            <Link to="/catalogo">Voltar ao Catálogo</Link>
          </Button>
        </div>
      </main>
    );
  }

  const hasDiscount = perfume.original_price && perfume.original_price > perfume.price;
  const discountPercent = hasDiscount 
    ? Math.round((1 - perfume.price / perfume.original_price) * 100) 
    : 0;

  const images = perfume.images?.length > 0 
    ? perfume.images 
    : ['https://images.pexels.com/photos/755992/pexels-photo-755992.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940'];

  const whatsappNumber = settings?.whatsapp_number || '5563991338936';
  const whatsappMessage = encodeURIComponent(`Olá! Gostaria de saber mais sobre o perfume ${perfume.name} (${perfume.brand}).`);

  return (
    <main className="pt-20 md:pt-24 min-h-screen" data-testid="product-page">
      {/* Breadcrumb */}
      <div className="bg-zinc-50 py-4">
        <div className="max-w-[1600px] mx-auto px-6 md:px-12">
          <nav className="text-xs text-zinc-500">
            <Link to="/" className="hover:text-zinc-900">Início</Link>
            <span className="mx-2">/</span>
            <Link to="/catalogo" className="hover:text-zinc-900">Catálogo</Link>
            <span className="mx-2">/</span>
            <span className="text-zinc-900">{perfume.name}</span>
          </nav>
        </div>
      </div>

      <div className="max-w-[1600px] mx-auto px-6 md:px-12 py-8 md:py-12">
        <div className="grid md:grid-cols-2 gap-8 md:gap-12 lg:gap-16">
          {/* Images */}
          <div className="space-y-4">
            <div className="relative aspect-square bg-zinc-50 overflow-hidden">
              <img
                src={images[selectedImage]}
                alt={perfume.name}
                className="w-full h-full object-contain"
                data-testid="product-main-image"
              />
              
              {/* Badges */}
              <div className="absolute top-4 left-4 flex flex-col gap-2">
                {perfume.is_featured && (
                  <span className="bg-zinc-900 text-white text-[10px] uppercase tracking-wider px-3 py-1">
                    Destaque
                  </span>
                )}
                {hasDiscount && (
                  <span className="bg-[#d4af37] text-white text-[10px] uppercase tracking-wider px-3 py-1">
                    -{discountPercent}%
                  </span>
                )}
              </div>

              {/* Image Navigation */}
              {images.length > 1 && (
                <>
                  <button
                    onClick={() => setSelectedImage(prev => prev === 0 ? images.length - 1 : prev - 1)}
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 flex items-center justify-center hover:bg-white transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setSelectedImage(prev => prev === images.length - 1 ? 0 : prev + 1)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 flex items-center justify-center hover:bg-white transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnails */}
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-2">
                {images.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`shrink-0 w-20 h-20 bg-zinc-50 overflow-hidden border-2 transition-colors ${
                      selectedImage === index ? 'border-zinc-900' : 'border-transparent'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="space-y-6">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-zinc-400 mb-2">
                {perfume.brand}
              </p>
              <h1 className="font-serif text-3xl md:text-4xl mb-2" data-testid="product-name">
                {perfume.name}
              </h1>
              <p className="text-zinc-500">{perfume.volume_ml}ml</p>
            </div>

            {/* Price */}
            <div className="flex items-baseline gap-3">
              <span className="font-serif text-3xl" data-testid="product-price">
                R$ {perfume.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
              {hasDiscount && (
                <span className="text-xl text-zinc-400 line-through">
                  R$ {perfume.original_price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              )}
            </div>

            {/* Tags */}
            <div className="flex flex-wrap gap-2">
              <span className="text-xs uppercase tracking-wider bg-zinc-100 px-3 py-1">
                {perfume.gender === 'masculine' ? 'Masculino' : perfume.gender === 'feminine' ? 'Feminino' : 'Unissex'}
              </span>
              <span className="text-xs uppercase tracking-wider bg-zinc-100 px-3 py-1">
                {perfume.olfactory_family}
              </span>
              {perfume.launch_year && (
                <span className="text-xs uppercase tracking-wider bg-zinc-100 px-3 py-1">
                  {perfume.launch_year}
                </span>
              )}
            </div>

            {/* Stock Status */}
            <div>
              {perfume.stock > 0 ? (
                <p className="text-sm text-green-600">Em estoque ({perfume.stock} unidades)</p>
              ) : (
                <p className="text-sm text-red-600">Produto esgotado</p>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                onClick={() => addToCart(perfume)}
                disabled={perfume.stock === 0}
                className="flex-1 rounded-none h-12 bg-zinc-900 hover:bg-zinc-800"
                data-testid="add-to-cart-button"
              >
                <ShoppingBag className="w-4 h-4 mr-2" />
                Adicionar ao Carrinho
              </Button>
              <Button
                variant="outline"
                className="rounded-none h-12"
                asChild
              >
                <a 
                  href={`https://wa.me/${whatsappNumber}?text=${whatsappMessage}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="whatsapp-button"
                >
                  <MessageCircle className="w-4 h-4 mr-2" />
                  WhatsApp
                </a>
              </Button>
            </div>

            {/* Description */}
            <div className="border-t border-zinc-200 pt-6">
              <h3 className="text-xs uppercase tracking-[0.2em] text-zinc-400 mb-3">Descrição</h3>
              <p className="text-zinc-600 leading-relaxed" data-testid="product-description">
                {perfume.description}
              </p>
            </div>

            {/* Accords */}
            {perfume.accords?.length > 0 && (
              <div className="border-t border-zinc-200 pt-6">
                <AccordsList accords={perfume.accords} />
              </div>
            )}
          </div>
        </div>

        {/* Olfactory Pyramid */}
        {perfume.pyramid && (
          <div className="border-t border-zinc-200 mt-12 pt-12">
            <h2 className="font-serif text-2xl text-center mb-8">Pirâmide Olfativa</h2>
            <OlfactoryPyramid pyramid={perfume.pyramid} />
          </div>
        )}
      </div>
    </main>
  );
};

export default ProductPage;

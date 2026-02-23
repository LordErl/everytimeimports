import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useCompare } from '../context/CompareContext';
import { perfumeApi } from '../lib/api';
import { getRandomQuote } from '../lib/quotes';
import { Button } from '../components/ui/button';
import { X, Plus, ShoppingBag, Star, Heart, Smile, Meh, Frown, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

const LOGO_URL = "https://customer-assets.emergentagent.com/job_luxury-fragrances-6/artifacts/a5jto6eo_ICONE.webp";

const AccordBar = ({ name, percentage, color }) => {
  const DEFAULT_COLORS = {
    "amadeirado": "#A3E635", "fresco": "#67E8F9", "cítrico": "#FDE047",
    "aromático": "#5EEAD4", "almiscarado": "#E9D5FF", "floral": "#F9A8D4",
    "oriental": "#FB923C", "oud": "#7C3AED", "doce": "#EF4444",
    "baunilha": "#FEF9C3", "aquático": "#38BDF8", "rosado": "#FDA4AF",
  };
  const bgColor = color || DEFAULT_COLORS[name.toLowerCase()] || '#E5E7EB';
  
  return (
    <div className="flex items-center gap-2 text-xs">
      <div 
        className="w-3 h-3 rounded-full shrink-0"
        style={{ backgroundColor: bgColor }}
      />
      <span className="text-zinc-600 truncate flex-1">{name}</span>
      <span className="text-zinc-400">{percentage}%</span>
    </div>
  );
};

const NotesList = ({ notes, label }) => (
  <div className="mb-3">
    <p className="text-[10px] uppercase tracking-wider text-[#d4af37] mb-1">{label}</p>
    <p className="text-xs text-zinc-600">
      {notes?.map(n => n.name).join(', ') || '-'}
    </p>
  </div>
);

const RatingDisplay = ({ ratings }) => {
  if (!ratings) return <p className="text-xs text-zinc-400">Sem avaliações</p>;
  
  const ur = ratings.user_ratings || {};
  const total = (ur.love || 0) + (ur.like || 0) + (ur.ok || 0) + (ur.dislike || 0) + (ur.hate || 0);
  
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Star className="w-4 h-4 fill-[#d4af37] text-[#d4af37]" />
        <span className="font-medium">{ratings.average_score?.toFixed(1) || '-'}</span>
        <span className="text-xs text-zinc-400">({total} votos)</span>
      </div>
      <div className="grid grid-cols-5 gap-1 text-center">
        <div>
          <Heart className="w-3 h-3 mx-auto text-red-500" />
          <span className="text-[10px] text-zinc-500">{ur.love || 0}</span>
        </div>
        <div>
          <Smile className="w-3 h-3 mx-auto text-pink-400" />
          <span className="text-[10px] text-zinc-500">{ur.like || 0}</span>
        </div>
        <div>
          <Meh className="w-3 h-3 mx-auto text-zinc-400" />
          <span className="text-[10px] text-zinc-500">{ur.ok || 0}</span>
        </div>
        <div>
          <Frown className="w-3 h-3 mx-auto text-zinc-500" />
          <span className="text-[10px] text-zinc-500">{ur.dislike || 0}</span>
        </div>
        <div>
          <AlertCircle className="w-3 h-3 mx-auto text-zinc-600" />
          <span className="text-[10px] text-zinc-500">{ur.hate || 0}</span>
        </div>
      </div>
    </div>
  );
};

const PerfumeColumn = ({ perfume, ratings, onRemove, onAddToCart }) => {
  const hasDiscount = perfume.original_price && perfume.original_price > perfume.price;
  
  return (
    <div className="bg-white border border-zinc-200 relative" data-testid={`compare-column-${perfume.id}`}>
      {/* Remove Button */}
      <button
        onClick={() => onRemove(perfume.id)}
        className="absolute top-2 right-2 z-10 w-6 h-6 bg-zinc-100 rounded-full flex items-center justify-center hover:bg-zinc-200 transition-colors"
      >
        <X className="w-3 h-3" />
      </button>
      
      {/* Image */}
      <div className="aspect-square bg-zinc-50 p-4">
        <img
          src={perfume.images?.[0] || 'https://images.pexels.com/photos/755992/pexels-photo-755992.jpeg'}
          alt={perfume.name}
          className="w-full h-full object-contain"
        />
      </div>
      
      {/* Info */}
      <div className="p-4 space-y-4">
        {/* Name & Brand */}
        <div>
          <p className="text-[10px] uppercase tracking-wider text-zinc-400">{perfume.brand}</p>
          <Link 
            to={`/produto/${perfume.id}`}
            className="font-serif text-lg hover:text-[#d4af37] transition-colors block"
          >
            {perfume.name}
          </Link>
          <p className="text-xs text-zinc-500">{perfume.volume_ml}ml</p>
        </div>
        
        {/* Price */}
        <div>
          <span className="text-lg font-medium text-[#d4af37]">
            R$ {perfume.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </span>
          {hasDiscount && (
            <span className="text-sm text-zinc-400 line-through ml-2">
              R$ {perfume.original_price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
          )}
        </div>
        
        {/* Tags */}
        <div className="flex flex-wrap gap-1">
          <span className="text-[10px] uppercase tracking-wider bg-zinc-100 px-2 py-0.5">
            {perfume.gender === 'masculine' ? 'Masc' : perfume.gender === 'feminine' ? 'Fem' : 'Uni'}
          </span>
          <span className="text-[10px] uppercase tracking-wider bg-zinc-100 px-2 py-0.5">
            {perfume.olfactory_family}
          </span>
        </div>
        
        {/* Ratings */}
        <div className="border-t border-zinc-100 pt-4">
          <p className="text-[10px] uppercase tracking-wider text-zinc-400 mb-2">Avaliação</p>
          <RatingDisplay ratings={ratings} />
        </div>
        
        {/* Accords */}
        <div className="border-t border-zinc-100 pt-4">
          <p className="text-[10px] uppercase tracking-wider text-zinc-400 mb-2">Acordes</p>
          <div className="space-y-1">
            {perfume.accords?.slice(0, 5).map((accord, i) => (
              <AccordBar key={i} {...accord} />
            ))}
          </div>
        </div>
        
        {/* Pyramid */}
        <div className="border-t border-zinc-100 pt-4">
          <p className="text-[10px] uppercase tracking-wider text-zinc-400 mb-2">Pirâmide Olfativa</p>
          <NotesList notes={perfume.pyramid?.top_notes} label="Topo" />
          <NotesList notes={perfume.pyramid?.heart_notes} label="Coração" />
          <NotesList notes={perfume.pyramid?.base_notes} label="Fundo" />
        </div>
        
        {/* Add to Cart */}
        <Button
          onClick={() => onAddToCart(perfume)}
          disabled={perfume.stock === 0}
          className="w-full rounded-none bg-zinc-900 hover:bg-zinc-800 text-sm"
        >
          <ShoppingBag className="w-4 h-4 mr-2" />
          Adicionar
        </Button>
      </div>
    </div>
  );
};

const EmptySlot = ({ onBrowse }) => (
  <div className="bg-zinc-50 border-2 border-dashed border-zinc-300 flex flex-col items-center justify-center min-h-[600px]">
    <Plus className="w-12 h-12 text-zinc-300 mb-4" />
    <p className="text-zinc-500 mb-4">Adicionar perfume</p>
    <Button 
      variant="outline" 
      className="rounded-none"
      onClick={onBrowse}
    >
      Explorar Catálogo
    </Button>
  </div>
);

export const ComparePage = () => {
  const { compareList, removeFromCompare, clearCompare } = useCompare();
  const { addToCart } = useApp();
  const [ratingsMap, setRatingsMap] = useState({});
  const [quote] = useState(() => getRandomQuote(true));

  useEffect(() => {
    const fetchRatings = async () => {
      const newRatings = {};
      for (const perfume of compareList) {
        try {
          const res = await perfumeApi.getRatings(perfume.id);
          newRatings[perfume.id] = res.data;
        } catch (error) {
          console.error('Error fetching ratings:', error);
        }
      }
      setRatingsMap(newRatings);
    };
    
    if (compareList.length > 0) {
      fetchRatings();
    }
  }, [compareList]);

  const slots = [...compareList];
  while (slots.length < 3) {
    slots.push(null);
  }

  return (
    <main className="pt-24 md:pt-28 min-h-screen bg-zinc-50" data-testid="compare-page">
      {/* Header */}
      <div className="bg-white border-b border-zinc-100 py-8">
        <div className="max-w-[1600px] mx-auto px-6 md:px-12">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-serif text-3xl md:text-4xl mb-2">Comparar Fragrâncias</h1>
              <p className="text-zinc-500">
                Compare até 3 perfumes lado a lado para encontrar sua fragrância ideal.
              </p>
            </div>
            {compareList.length > 0 && (
              <Button
                variant="outline"
                className="rounded-none"
                onClick={clearCompare}
              >
                Limpar Comparação
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Comparison Grid */}
      <div className="max-w-[1600px] mx-auto px-6 md:px-12 py-8">
        {compareList.length === 0 ? (
          <div className="text-center py-16">
            <img src={LOGO_URL} alt="IE" className="w-24 h-24 mx-auto mb-6 opacity-50" />
            <h2 className="font-serif text-2xl mb-4">Nenhum perfume para comparar</h2>
            <p className="text-zinc-500 mb-6">
              Navegue pelo catálogo e clique em "Comparar" nos perfumes que deseja analisar.
            </p>
            <Button asChild className="rounded-none bg-zinc-900 hover:bg-zinc-800">
              <Link to="/catalogo">Explorar Catálogo</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {slots.map((perfume, index) => (
              perfume ? (
                <PerfumeColumn
                  key={perfume.id}
                  perfume={perfume}
                  ratings={ratingsMap[perfume.id]}
                  onRemove={removeFromCompare}
                  onAddToCart={addToCart}
                />
              ) : (
                <EmptySlot 
                  key={`empty-${index}`} 
                  onBrowse={() => window.location.href = '/catalogo'}
                />
              )
            ))}
          </div>
        )}
      </div>

      {/* Quote */}
      <div className="bg-zinc-900 py-12">
        <div className="max-w-[1600px] mx-auto px-6 md:px-12 text-center">
          <p className="text-lg italic text-zinc-300 mb-2">
            "{quote.quote}"
          </p>
          <p className="text-sm text-[#d4af37]">– {quote.author}</p>
        </div>
      </div>
    </main>
  );
};

export default ComparePage;

import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useCompare } from '../../context/CompareContext';
import { ShoppingBag, GitCompare, Check } from 'lucide-react';

export const ProductCard = ({ perfume, className = '' }) => {
  const { addToCart } = useApp();
  const { addToCompare, removeFromCompare, isInCompare, canAddMore } = useCompare();
  
  const hasDiscount = perfume.original_price && perfume.original_price > perfume.price;
  const discountPercent = hasDiscount 
    ? Math.round((1 - perfume.price / perfume.original_price) * 100) 
    : 0;

  const inCompare = isInCompare(perfume.id);

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(perfume);
  };

  const handleToggleCompare = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (inCompare) {
      removeFromCompare(perfume.id);
    } else if (canAddMore) {
      addToCompare(perfume);
    }
  };

  return (
    <Link 
      to={`/produto/${perfume.id}`}
      className={`group block ${className}`}
      data-testid={`product-card-${perfume.id}`}
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-zinc-50 mb-4">
        {/* Badges */}
        <div className="absolute top-3 left-3 z-10 flex flex-col gap-2">
          {perfume.is_featured && (
            <span className="bg-zinc-900 text-white text-[10px] uppercase tracking-wider px-2 py-1">
              Destaque
            </span>
          )}
          {hasDiscount && (
            <span className="bg-[#d4af37] text-white text-[10px] uppercase tracking-wider px-2 py-1">
              -{discountPercent}%
            </span>
          )}
          {perfume.stock === 0 && (
            <span className="bg-zinc-500 text-white text-[10px] uppercase tracking-wider px-2 py-1">
              Esgotado
            </span>
          )}
        </div>

        {/* Action Buttons */}
        <div className="absolute bottom-3 right-3 z-10 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          {/* Compare Button */}
          <button
            onClick={handleToggleCompare}
            disabled={!inCompare && !canAddMore}
            className={`w-10 h-10 rounded-none flex items-center justify-center transition-colors ${
              inCompare 
                ? 'bg-[#d4af37] text-white' 
                : 'bg-white hover:bg-zinc-100'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
            title={inCompare ? 'Remover da comparação' : 'Adicionar à comparação'}
            data-testid={`compare-btn-${perfume.id}`}
          >
            {inCompare ? <Check className="w-4 h-4" /> : <GitCompare className="w-4 h-4" />}
          </button>
          
          {/* Add to Cart Button */}
          <button
            onClick={handleAddToCart}
            disabled={perfume.stock === 0}
            className="w-10 h-10 bg-white rounded-none flex items-center justify-center hover:bg-zinc-100 disabled:opacity-50 disabled:cursor-not-allowed"
            data-testid={`add-to-cart-${perfume.id}`}
          >
            <ShoppingBag className="w-4 h-4" />
          </button>
        </div>

        {/* Image */}
        <img
          src={perfume.images?.[0] || 'https://images.pexels.com/photos/755992/pexels-photo-755992.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940'}
          alt={perfume.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
        />
      </div>

      {/* Info */}
      <div className="space-y-1">
        <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-400">
          {perfume.brand}
        </p>
        <h3 className="font-serif text-lg text-zinc-900 group-hover:text-[#d4af37] transition-colors">
          {perfume.name}
        </h3>
        <p className="text-xs text-zinc-500">{perfume.volume_ml}ml</p>
        <div className="flex items-center gap-2 pt-1">
          <span className="text-base font-medium text-zinc-900">
            R$ {perfume.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </span>
          {hasDiscount && (
            <span className="text-sm text-zinc-400 line-through">
              R$ {perfume.original_price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
};

export default ProductCard;

import React from 'react';
import { Link } from 'react-router-dom';
import { useCompare } from '../../context/CompareContext';
import { X, GitCompare } from 'lucide-react';
import { Button } from '../ui/button';

export const CompareBar = () => {
  const { compareList, removeFromCompare, isCompareOpen, setIsCompareOpen } = useCompare();

  if (compareList.length === 0) return null;

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsCompareOpen(!isCompareOpen)}
        className="fixed bottom-24 left-6 z-40 w-14 h-14 bg-[#d4af37] text-white rounded-full shadow-lg flex items-center justify-center hover:bg-[#c9a42f] transition-all"
        data-testid="compare-toggle"
      >
        <GitCompare className="w-6 h-6" />
        <span className="absolute -top-1 -right-1 w-5 h-5 bg-zinc-900 text-white text-[10px] rounded-full flex items-center justify-center">
          {compareList.length}
        </span>
      </button>

      {/* Compare Bar */}
      <div 
        className={`fixed bottom-0 left-0 right-0 bg-white border-t border-zinc-200 shadow-xl z-40 transition-transform duration-300 ${
          isCompareOpen ? 'translate-y-0' : 'translate-y-full'
        }`}
        data-testid="compare-bar"
      >
        <div className="max-w-[1600px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            {/* Title */}
            <div className="flex items-center gap-3">
              <GitCompare className="w-5 h-5 text-[#d4af37]" />
              <span className="text-sm font-medium">
                Comparando {compareList.length} de 3 perfumes
              </span>
            </div>

            {/* Perfume Pills */}
            <div className="flex-1 flex items-center gap-3 overflow-x-auto">
              {compareList.map(perfume => (
                <div 
                  key={perfume.id}
                  className="flex items-center gap-2 bg-zinc-100 px-3 py-2 shrink-0"
                >
                  <img 
                    src={perfume.images?.[0] || 'https://images.pexels.com/photos/755992/pexels-photo-755992.jpeg'}
                    alt={perfume.name}
                    className="w-8 h-8 object-cover"
                  />
                  <span className="text-sm">{perfume.name}</span>
                  <button
                    onClick={() => removeFromCompare(perfume.id)}
                    className="p-1 hover:bg-zinc-200 rounded-full"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                className="rounded-none"
                onClick={() => setIsCompareOpen(false)}
              >
                Fechar
              </Button>
              <Button
                size="sm"
                className="rounded-none bg-[#d4af37] hover:bg-[#c9a42f]"
                asChild
              >
                <Link to="/comparar">
                  Ver Comparação
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default CompareBar;

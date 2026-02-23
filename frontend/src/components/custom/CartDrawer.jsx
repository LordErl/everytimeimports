import React, { useState, useEffect } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '../ui/sheet';
import { Button } from '../ui/button';
import { useApp } from '../../context/AppContext';
import { Minus, Plus, X, ShoppingBag } from 'lucide-react';
import { perfumeApi } from '../../lib/api';
import { Link } from 'react-router-dom';

const CartItem = ({ item, perfumeDetails, onRemove, onUpdateQuantity }) => {
  const perfume = perfumeDetails[item.perfume_id];
  
  if (!perfume) return null;

  return (
    <div className="flex gap-4 py-4 border-b border-zinc-100" data-testid={`cart-item-${item.perfume_id}`}>
      <img
        src={perfume.images?.[0] || 'https://images.pexels.com/photos/755992/pexels-photo-755992.jpeg'}
        alt={perfume.name}
        className="w-20 h-24 object-cover bg-zinc-50"
      />
      <div className="flex-1">
        <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-400">{perfume.brand}</p>
        <h4 className="font-serif text-sm">{perfume.name}</h4>
        <p className="text-xs text-zinc-500 mt-1">{perfume.volume_ml}ml</p>
        
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => onUpdateQuantity(item.perfume_id, item.quantity - 1)}
              className="w-6 h-6 border border-zinc-200 flex items-center justify-center hover:bg-zinc-50"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="text-sm w-6 text-center">{item.quantity}</span>
            <button
              onClick={() => onUpdateQuantity(item.perfume_id, item.quantity + 1)}
              className="w-6 h-6 border border-zinc-200 flex items-center justify-center hover:bg-zinc-50"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
          <span className="text-sm font-medium">
            R$ {(item.price * item.quantity).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </span>
        </div>
      </div>
      <button
        onClick={() => onRemove(item.perfume_id)}
        className="p-1 hover:text-zinc-500"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

export const CartDrawer = () => {
  const { cart, cartOpen, setCartOpen, removeFromCart, updateCartQuantity, settings } = useApp();
  const [perfumeDetails, setPerfumeDetails] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchPerfumeDetails = async () => {
      if (!cart?.items?.length) return;
      
      setLoading(true);
      const details = {};
      
      for (const item of cart.items) {
        if (!perfumeDetails[item.perfume_id]) {
          try {
            const res = await perfumeApi.getById(item.perfume_id);
            details[item.perfume_id] = res.data;
          } catch (error) {
            console.error('Error fetching perfume:', error);
          }
        }
      }
      
      setPerfumeDetails(prev => ({ ...prev, ...details }));
      setLoading(false);
    };

    if (cartOpen) {
      fetchPerfumeDetails();
    }
  }, [cart?.items, cartOpen]);

  const whatsappNumber = settings?.whatsapp_number || '5563991338936';
  const whatsappMessage = encodeURIComponent(
    `Olá! Gostaria de finalizar minha compra.\n\nItens:\n${cart?.items?.map(item => {
      const p = perfumeDetails[item.perfume_id];
      return p ? `- ${p.name} (${item.quantity}x)` : '';
    }).filter(Boolean).join('\n')}\n\nTotal: R$ ${cart?.total?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
  );

  return (
    <Sheet open={cartOpen} onOpenChange={setCartOpen}>
      <SheetContent className="w-full sm:max-w-md flex flex-col" data-testid="cart-drawer">
        <SheetHeader>
          <SheetTitle className="font-serif text-xl">Seu Carrinho</SheetTitle>
        </SheetHeader>

        {!cart?.items?.length ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <ShoppingBag className="w-12 h-12 text-zinc-300 mb-4" />
            <p className="text-zinc-500 mb-4">Seu carrinho está vazio</p>
            <Button asChild variant="outline" onClick={() => setCartOpen(false)}>
              <Link to="/catalogo">Explorar Catálogo</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto">
              {cart.items.map(item => (
                <CartItem
                  key={item.perfume_id}
                  item={item}
                  perfumeDetails={perfumeDetails}
                  onRemove={removeFromCart}
                  onUpdateQuantity={updateCartQuantity}
                />
              ))}
            </div>

            <div className="border-t border-zinc-200 pt-4 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm uppercase tracking-wider">Subtotal</span>
                <span className="font-serif text-xl">
                  R$ {cart.total?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <p className="text-xs text-zinc-500">
                Frete calculado no checkout
              </p>
              <Button 
                className="w-full bg-[#d4af37] hover:bg-[#c9a42f] text-zinc-900 rounded-none h-12"
                asChild
              >
                <Link to="/checkout" onClick={() => setCartOpen(false)} data-testid="checkout-btn">
                  Finalizar Compra
                </Link>
              </Button>
              <Button 
                className="w-full bg-zinc-900 hover:bg-zinc-800 text-white rounded-none h-12"
                asChild
              >
                <a 
                  href={`https://wa.me/${whatsappNumber}?text=${whatsappMessage}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="checkout-whatsapp"
                >
                  Finalizar via WhatsApp
                </a>
              </Button>
              <Button 
                variant="outline" 
                className="w-full rounded-none h-12"
                onClick={() => setCartOpen(false)}
              >
                Continuar Comprando
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default CartDrawer;

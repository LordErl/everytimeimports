import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { leadApi, cartApi, authApi, settingsApi } from '../lib/api';
import { v4 as uuidv4 } from 'uuid';

const AppContext = createContext(null);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [lead, setLead] = useState(null);
  const [cart, setCart] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cartOpen, setCartOpen] = useState(false);

  // Generate or retrieve fingerprint for lead tracking
  const getFingerprint = useCallback(() => {
    let fp = localStorage.getItem('visitor_fingerprint');
    if (!fp) {
      fp = uuidv4();
      localStorage.setItem('visitor_fingerprint', fp);
    }
    return fp;
  }, []);

  // Initialize app - create lead, check auth
  useEffect(() => {
    const initApp = async () => {
      try {
        // Get settings
        const settingsRes = await settingsApi.get();
        setSettings(settingsRes.data);

        // Check if user is logged in
        const token = localStorage.getItem('token');
        if (token) {
          try {
            const userRes = await authApi.me();
            setUser(userRes.data);
          } catch {
            localStorage.removeItem('token');
          }
        }

        // Create or update lead
        const fingerprint = getFingerprint();
        const leadRes = await leadApi.create({ fingerprint, source: 'website' });
        setLead(leadRes.data);
        localStorage.setItem('lead_id', leadRes.data.id);

        // Get or create cart
        let cartId = localStorage.getItem('cart_id');
        if (cartId) {
          try {
            const cartRes = await cartApi.get(cartId);
            setCart(cartRes.data);
          } catch {
            // Cart not found, create new
            cartId = null;
          }
        }
        
        if (!cartId) {
          const cartRes = await cartApi.create(leadRes.data.id, null);
          setCart(cartRes.data);
          localStorage.setItem('cart_id', cartRes.data.id);
        }
      } catch (error) {
        console.error('Error initializing app:', error);
      } finally {
        setLoading(false);
      }
    };

    initApp();
  }, [getFingerprint]);

  const login = async (email, password) => {
    const res = await authApi.login({ email, password });
    localStorage.setItem('token', res.data.token);
    setUser(res.data.user);
    return res.data;
  };

  const register = async (data) => {
    const res = await authApi.register(data);
    localStorage.setItem('token', res.data.token);
    setUser(res.data.user);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  const addToCart = async (perfume) => {
    if (!cart) return;
    
    const item = {
      perfume_id: perfume.id,
      quantity: 1,
      price: perfume.price,
    };
    
    const res = await cartApi.addItem(cart.id, item);
    setCart(res.data);
    setCartOpen(true);
  };

  const removeFromCart = async (perfumeId) => {
    if (!cart) return;
    await cartApi.removeItem(cart.id, perfumeId);
    const res = await cartApi.get(cart.id);
    setCart(res.data);
  };

  const updateCartQuantity = async (perfumeId, quantity) => {
    if (!cart) return;
    // For simplicity, remove and re-add with new quantity
    // In production, you'd have an update endpoint
    const item = cart.items.find(i => i.perfume_id === perfumeId);
    if (item) {
      await cartApi.removeItem(cart.id, perfumeId);
      if (quantity > 0) {
        await cartApi.addItem(cart.id, { ...item, quantity });
      }
      const res = await cartApi.get(cart.id);
      setCart(res.data);
    }
  };

  const cartItemCount = cart?.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;

  const value = {
    user,
    lead,
    cart,
    settings,
    loading,
    cartOpen,
    setCartOpen,
    login,
    register,
    logout,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    cartItemCount,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

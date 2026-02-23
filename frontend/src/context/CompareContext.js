import React, { createContext, useContext, useState, useCallback } from 'react';

const CompareContext = createContext(null);

export const useCompare = () => {
  const context = useContext(CompareContext);
  if (!context) {
    throw new Error('useCompare must be used within CompareProvider');
  }
  return context;
};

export const CompareProvider = ({ children }) => {
  const [compareList, setCompareList] = useState([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const MAX_COMPARE = 3;

  const addToCompare = useCallback((perfume) => {
    setCompareList(prev => {
      if (prev.find(p => p.id === perfume.id)) {
        return prev; // Already in list
      }
      if (prev.length >= MAX_COMPARE) {
        return prev; // Max reached
      }
      return [...prev, perfume];
    });
  }, []);

  const removeFromCompare = useCallback((perfumeId) => {
    setCompareList(prev => prev.filter(p => p.id !== perfumeId));
  }, []);

  const isInCompare = useCallback((perfumeId) => {
    return compareList.some(p => p.id === perfumeId);
  }, [compareList]);

  const clearCompare = useCallback(() => {
    setCompareList([]);
  }, []);

  const canAddMore = compareList.length < MAX_COMPARE;

  return (
    <CompareContext.Provider value={{
      compareList,
      addToCompare,
      removeFromCompare,
      isInCompare,
      clearCompare,
      canAddMore,
      isCompareOpen,
      setIsCompareOpen,
      MAX_COMPARE
    }}>
      {children}
    </CompareContext.Provider>
  );
};

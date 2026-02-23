import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ProductCard } from '../components/custom/ProductCard';
import { perfumeApi } from '../lib/api';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '../components/ui/sheet';

const OLFACTORY_FAMILIES = [
  { value: 'all', label: 'Todas as Famílias' },
  { value: 'woody', label: 'Amadeirado' },
  { value: 'floral', label: 'Floral' },
  { value: 'oriental', label: 'Oriental' },
  { value: 'fresh', label: 'Fresco' },
  { value: 'citrus', label: 'Cítrico' },
  { value: 'aromatic', label: 'Aromático' },
  { value: 'gourmand', label: 'Gourmand' },
];

const GENDERS = [
  { value: 'all', label: 'Todos' },
  { value: 'masculine', label: 'Masculino' },
  { value: 'feminine', label: 'Feminino' },
  { value: 'unisex', label: 'Unissex' },
];

const FilterSidebar = ({ filters, setFilters, onApply, isMobile = false }) => (
  <div className={`space-y-6 ${isMobile ? '' : 'sticky top-24'}`}>
    {/* Search */}
    <div>
      <label className="text-xs uppercase tracking-wider text-zinc-500 block mb-2">Buscar</label>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
        <Input
          placeholder="Nome ou marca..."
          value={filters.search}
          onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
          className="pl-10 rounded-none"
          data-testid="filter-search"
        />
      </div>
    </div>

    {/* Gender */}
    <div>
      <label className="text-xs uppercase tracking-wider text-zinc-500 block mb-2">Gênero</label>
      <Select 
        value={filters.gender} 
        onValueChange={(value) => setFilters(prev => ({ ...prev, gender: value }))}
      >
        <SelectTrigger className="rounded-none" data-testid="filter-gender">
          <SelectValue placeholder="Selecione" />
        </SelectTrigger>
        <SelectContent>
          {GENDERS.map(g => (
            <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>

    {/* Olfactory Family */}
    <div>
      <label className="text-xs uppercase tracking-wider text-zinc-500 block mb-2">Família Olfativa</label>
      <Select 
        value={filters.olfactory_family} 
        onValueChange={(value) => setFilters(prev => ({ ...prev, olfactory_family: value }))}
      >
        <SelectTrigger className="rounded-none" data-testid="filter-family">
          <SelectValue placeholder="Selecione" />
        </SelectTrigger>
        <SelectContent>
          {OLFACTORY_FAMILIES.map(f => (
            <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>

    {/* Price Range */}
    <div>
      <label className="text-xs uppercase tracking-wider text-zinc-500 block mb-2">Faixa de Preço</label>
      <div className="flex gap-2">
        <Input
          type="number"
          placeholder="Mín"
          value={filters.min_price}
          onChange={(e) => setFilters(prev => ({ ...prev, min_price: e.target.value }))}
          className="rounded-none"
          data-testid="filter-min-price"
        />
        <Input
          type="number"
          placeholder="Máx"
          value={filters.max_price}
          onChange={(e) => setFilters(prev => ({ ...prev, max_price: e.target.value }))}
          className="rounded-none"
          data-testid="filter-max-price"
        />
      </div>
    </div>

    {/* Special Filters */}
    <div className="space-y-2">
      <label className="text-xs uppercase tracking-wider text-zinc-500 block mb-2">Filtros Especiais</label>
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={filters.is_featured === 'true'}
          onChange={(e) => setFilters(prev => ({ 
            ...prev, 
            is_featured: e.target.checked ? 'true' : '' 
          }))}
          className="rounded-none"
        />
        <span className="text-sm">Apenas Destaques</span>
      </label>
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={filters.is_promotion === 'true'}
          onChange={(e) => setFilters(prev => ({ 
            ...prev, 
            is_promotion: e.target.checked ? 'true' : '' 
          }))}
          className="rounded-none"
        />
        <span className="text-sm">Em Promoção</span>
      </label>
    </div>

    <Button 
      onClick={onApply}
      className="w-full rounded-none bg-zinc-900 hover:bg-zinc-800"
      data-testid="apply-filters"
    >
      Aplicar Filtros
    </Button>
  </div>
);

export const CatalogPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [perfumes, setPerfumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    gender: searchParams.get('gender') || 'all',
    olfactory_family: searchParams.get('olfactory_family') || 'all',
    min_price: searchParams.get('min_price') || '',
    max_price: searchParams.get('max_price') || '',
    is_featured: searchParams.get('is_featured') || '',
    is_promotion: searchParams.get('is_promotion') || '',
  });
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const fetchPerfumes = async (params) => {
    setLoading(true);
    try {
      const queryParams = {};
      if (params.search) queryParams.search = params.search;
      if (params.gender && params.gender !== 'all') queryParams.gender = params.gender;
      if (params.olfactory_family && params.olfactory_family !== 'all') queryParams.olfactory_family = params.olfactory_family;
      if (params.min_price) queryParams.min_price = parseFloat(params.min_price);
      if (params.max_price) queryParams.max_price = parseFloat(params.max_price);
      if (params.is_featured === 'true') queryParams.is_featured = true;
      if (params.is_promotion === 'true') queryParams.is_promotion = true;

      const res = await perfumeApi.getAll(queryParams);
      setPerfumes(res.data);
    } catch (error) {
      console.error('Error fetching perfumes:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const params = Object.fromEntries(searchParams.entries());
    setFilters({
      search: params.search || '',
      gender: params.gender || 'all',
      olfactory_family: params.olfactory_family || 'all',
      min_price: params.min_price || '',
      max_price: params.max_price || '',
      is_featured: params.is_featured || '',
      is_promotion: params.is_promotion || '',
    });
    fetchPerfumes(params);
  }, [searchParams]);

  const applyFilters = () => {
    const newParams = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value && value !== 'all') {
        newParams.set(key, value);
      }
    });
    setSearchParams(newParams);
    setMobileFiltersOpen(false);
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      gender: 'all',
      olfactory_family: 'all',
      min_price: '',
      max_price: '',
      is_featured: '',
      is_promotion: '',
    });
    setSearchParams({});
  };

  const hasActiveFilters = Object.values(filters).some(v => v && v !== 'all');

  return (
    <main className="pt-20 md:pt-24 min-h-screen" data-testid="catalog-page">
      {/* Header */}
      <div className="bg-zinc-50 py-12 md:py-16">
        <div className="max-w-[1600px] mx-auto px-6 md:px-12">
          <h1 className="font-serif text-3xl md:text-4xl text-center">Catálogo</h1>
          <p className="text-zinc-500 text-center mt-2">
            {loading ? 'Carregando...' : `${perfumes.length} fragrâncias disponíveis`}
          </p>
        </div>
      </div>

      <div className="max-w-[1600px] mx-auto px-6 md:px-12 py-8 md:py-12">
        <div className="flex md:gap-12">
          {/* Desktop Filters */}
          <aside className="hidden md:block w-64 shrink-0">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xs uppercase tracking-[0.2em] font-medium">Filtros</h2>
              {hasActiveFilters && (
                <button 
                  onClick={clearFilters}
                  className="text-xs text-zinc-500 hover:text-zinc-900 flex items-center gap-1"
                >
                  <X className="w-3 h-3" />
                  Limpar
                </button>
              )}
            </div>
            <FilterSidebar 
              filters={filters} 
              setFilters={setFilters} 
              onApply={applyFilters} 
            />
          </aside>

          {/* Main Content */}
          <div className="flex-1">
            {/* Mobile Filter Button */}
            <div className="md:hidden mb-6">
              <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" className="w-full rounded-none">
                    <SlidersHorizontal className="w-4 h-4 mr-2" />
                    Filtros
                    {hasActiveFilters && (
                      <span className="ml-2 w-5 h-5 bg-zinc-900 text-white rounded-full text-xs flex items-center justify-center">
                        !
                      </span>
                    )}
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-80">
                  <SheetHeader>
                    <SheetTitle className="font-serif">Filtros</SheetTitle>
                  </SheetHeader>
                  <div className="mt-6">
                    <FilterSidebar 
                      filters={filters} 
                      setFilters={setFilters} 
                      onApply={applyFilters}
                      isMobile
                    />
                  </div>
                </SheetContent>
              </Sheet>
            </div>

            {/* Products Grid */}
            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="aspect-[3/4] bg-zinc-100 mb-4" />
                    <div className="h-3 bg-zinc-100 w-1/3 mb-2" />
                    <div className="h-5 bg-zinc-100 w-2/3 mb-2" />
                    <div className="h-4 bg-zinc-100 w-1/4" />
                  </div>
                ))}
              </div>
            ) : perfumes.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-zinc-500 mb-4">Nenhum perfume encontrado com os filtros selecionados.</p>
                <Button onClick={clearFilters} variant="outline" className="rounded-none">
                  Limpar Filtros
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6" data-testid="products-grid">
                {perfumes.map(perfume => (
                  <ProductCard key={perfume.id} perfume={perfume} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
};

export default CatalogPage;

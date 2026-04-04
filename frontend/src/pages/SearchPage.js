import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { vehicleAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import VehicleCard from '@/components/VehicleCard';
import { X, SlidersHorizontal, ChevronLeft, ChevronRight } from 'lucide-react';

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [vehicles, setVehicles] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filterOptions, setFilterOptions] = useState({});
  const [models, setModels] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [compareList, setCompareList] = useState([]);

  const filters = {
    make: searchParams.get('make') || '',
    model: searchParams.get('model') || '',
    min_price: searchParams.get('min_price') || '',
    max_price: searchParams.get('max_price') || '',
    min_year: searchParams.get('min_year') || '',
    max_year: searchParams.get('max_year') || '',
    fuel_type: searchParams.get('fuel_type') || '',
    transmission: searchParams.get('transmission') || '',
    location: searchParams.get('location') || '',
    body_type: searchParams.get('body_type') || '',
    sort_by: searchParams.get('sort_by') || 'newest',
    page: parseInt(searchParams.get('page') || '1'),
  };

  const setFilter = (key, value) => {
    const newParams = new URLSearchParams(searchParams);
    // Treat "all_*" sentinel values as clearing the filter
    const isReset = !value || value.startsWith('all_');
    if (isReset) {
      newParams.delete(key);
    } else {
      newParams.set(key, value);
    }
    if (key !== 'page') newParams.set('page', '1');
    setSearchParams(newParams);
  };

  const clearFilters = () => {
    setSearchParams({});
  };

  const activeFilterCount = Object.entries(filters).filter(
    ([k, v]) => v && k !== 'sort_by' && k !== 'page'
  ).length;

  const fetchVehicles = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      Object.entries(filters).forEach(([k, v]) => {
        if (v && v !== '') params[k] = v;
      });
      params.limit = 12;
      const { data } = await vehicleAPI.search(params);
      setVehicles(data.vehicles);
      setTotal(data.total);
      setPages(data.pages);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetchVehicles(); }, [fetchVehicles]);

  useEffect(() => {
    vehicleAPI.filters().then(r => setFilterOptions(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (filters.make) {
      vehicleAPI.models(filters.make).then(r => setModels(r.data)).catch(() => {});
    } else {
      setModels([]);
    }
  }, [filters.make]);

  const toggleCompare = (vehicle) => {
    setCompareList(prev => {
      const exists = prev.find(v => v.id === vehicle.id);
      if (exists) return prev.filter(v => v.id !== vehicle.id);
      if (prev.length >= 4) return prev;
      return [...prev, vehicle];
    });
  };

  const priceRanges = [
    { label: 'Under 20k', min: '', max: '20000' },
    { label: '20k-30k', min: '20000', max: '30000' },
    { label: '30k-50k', min: '30000', max: '50000' },
    { label: '50k-75k', min: '50000', max: '75000' },
    { label: '75k+', min: '75000', max: '' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pt-16" data-testid="search-page">
      {/* Top bar */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl sm:text-3xl tracking-tight font-bold text-slate-900">
                {filters.make ? `${filters.make} ${filters.model || ''}` : 'All Vehicles'}
              </h1>
              <p className="text-sm text-slate-500 mt-1">{total} vehicles found</p>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                className="md:hidden rounded-sm border-slate-300 gap-2"
                onClick={() => setShowFilters(!showFilters)}
                data-testid="mobile-filter-toggle"
              >
                <SlidersHorizontal className="h-4 w-4" /> Filters
                {activeFilterCount > 0 && (
                  <Badge className="bg-red-600 text-white border-0 rounded-full text-xs ml-1">{activeFilterCount}</Badge>
                )}
              </Button>
              <Select value={filters.sort_by} onValueChange={(v) => setFilter('sort_by', v)}>
                <SelectTrigger className="w-[160px] rounded-sm border-slate-300" data-testid="sort-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest first</SelectItem>
                  <SelectItem value="oldest">Oldest first</SelectItem>
                  <SelectItem value="price_low">Price: Low-High</SelectItem>
                  <SelectItem value="price_high">Price: High-Low</SelectItem>
                  <SelectItem value="mileage_low">Lowest mileage</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Active filters */}
          {activeFilterCount > 0 && (
            <div className="flex flex-wrap items-center gap-2 mt-4" data-testid="active-filters">
              {Object.entries(filters).map(([key, val]) => {
                if (!val || key === 'sort_by' || key === 'page') return null;
                return (
                  <button
                    key={key}
                    onClick={() => setFilter(key, '')}
                    className="inline-flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-sm px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200 transition-colors"
                  >
                    {key.replace('_', ' ')}: {val}
                    <X className="h-3 w-3" />
                  </button>
                );
              })}
              <button onClick={clearFilters} className="text-xs text-red-600 font-medium hover:text-red-700" data-testid="clear-all-filters">
                Clear all
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-8">
          {/* Sidebar Filters */}
          <aside className={`${showFilters ? 'fixed inset-0 z-40 bg-white overflow-y-auto p-6 md:relative md:inset-auto md:z-auto md:bg-transparent md:p-0' : 'hidden md:block'} w-full md:w-64 flex-shrink-0`} data-testid="filters-sidebar">
            <div className="md:sticky md:top-24 space-y-6">
              <div className="flex items-center justify-between md:hidden">
                <h3 className="text-lg font-bold text-slate-900">Filters</h3>
                <Button variant="ghost" size="icon" onClick={() => setShowFilters(false)}>
                  <X className="h-5 w-5" />
                </Button>
              </div>

              {/* Make */}
              <div>
                <label className="text-xs tracking-[0.15em] uppercase font-bold text-slate-500 mb-2 block">Make</label>
                <Select value={filters.make} onValueChange={(v) => setFilter('make', v)}>
                  <SelectTrigger className="rounded-sm border-slate-300" data-testid="filter-make">
                    <SelectValue placeholder="Any Make" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all_makes">Any Make</SelectItem>
                    {(filterOptions.makes || []).map(m => (
                      <SelectItem key={m} value={m}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Model */}
              <div>
                <label className="text-xs tracking-[0.15em] uppercase font-bold text-slate-500 mb-2 block">Model</label>
                <Select value={filters.model} onValueChange={(v) => setFilter('model', v)} disabled={!filters.make}>
                  <SelectTrigger className="rounded-sm border-slate-300" data-testid="filter-model">
                    <SelectValue placeholder="Any Model" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all_models">Any Model</SelectItem>
                    {models.map(m => (
                      <SelectItem key={m} value={m}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Price Range */}
              <div>
                <label className="text-xs tracking-[0.15em] uppercase font-bold text-slate-500 mb-2 block">Price Range</label>
                <div className="space-y-1">
                  {priceRanges.map(r => (
                    <button
                      key={r.label}
                      onClick={() => { setFilter('min_price', r.min); setFilter('max_price', r.max); }}
                      className={`w-full text-left px-3 py-2 text-sm rounded-sm transition-colors ${
                        filters.min_price === r.min && filters.max_price === r.max
                          ? 'bg-red-50 text-red-600 border border-red-200'
                          : 'hover:bg-slate-100 text-slate-600'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Fuel Type */}
              <div>
                <label className="text-xs tracking-[0.15em] uppercase font-bold text-slate-500 mb-2 block">Fuel Type</label>
                <Select value={filters.fuel_type} onValueChange={(v) => setFilter('fuel_type', v)}>
                  <SelectTrigger className="rounded-sm border-slate-300" data-testid="filter-fuel">
                    <SelectValue placeholder="Any Fuel" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all_fuel">Any Fuel</SelectItem>
                    {(filterOptions.fuel_types || []).map(f => (
                      <SelectItem key={f} value={f}>{f}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Transmission */}
              <div>
                <label className="text-xs tracking-[0.15em] uppercase font-bold text-slate-500 mb-2 block">Transmission</label>
                <Select value={filters.transmission} onValueChange={(v) => setFilter('transmission', v)}>
                  <SelectTrigger className="rounded-sm border-slate-300" data-testid="filter-transmission">
                    <SelectValue placeholder="Any" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all_trans">Any</SelectItem>
                    {(filterOptions.transmissions || []).map(t => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Body Type */}
              <div>
                <label className="text-xs tracking-[0.15em] uppercase font-bold text-slate-500 mb-2 block">Body Type</label>
                <Select value={filters.body_type} onValueChange={(v) => setFilter('body_type', v)}>
                  <SelectTrigger className="rounded-sm border-slate-300" data-testid="filter-body">
                    <SelectValue placeholder="Any" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all_body">Any</SelectItem>
                    {(filterOptions.body_types || []).map(b => (
                      <SelectItem key={b} value={b}>{b}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Location */}
              <div>
                <label className="text-xs tracking-[0.15em] uppercase font-bold text-slate-500 mb-2 block">Location</label>
                <Select value={filters.location} onValueChange={(v) => setFilter('location', v)}>
                  <SelectTrigger className="rounded-sm border-slate-300" data-testid="filter-location">
                    <SelectValue placeholder="Any" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all_loc">Any</SelectItem>
                    {(filterOptions.locations || []).map(l => (
                      <SelectItem key={l} value={l}>{l}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button onClick={clearFilters} variant="outline" className="w-full rounded-sm border-slate-300" data-testid="reset-filters-btn">
                Reset All Filters
              </Button>
            </div>
          </aside>

          {/* Results */}
          <div className="flex-1 min-w-0">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="bg-white border border-slate-200 rounded-sm overflow-hidden animate-pulse">
                    <div className="aspect-[16/10] bg-slate-200" />
                    <div className="p-4 space-y-3">
                      <div className="h-5 bg-slate-200 rounded w-3/4" />
                      <div className="h-6 bg-slate-200 rounded w-1/2" />
                      <div className="grid grid-cols-2 gap-2">
                        <div className="h-4 bg-slate-200 rounded" />
                        <div className="h-4 bg-slate-200 rounded" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : vehicles.length === 0 ? (
              <div className="text-center py-20" data-testid="no-results">
                <p className="text-lg font-bold text-slate-900 mb-2">No vehicles found</p>
                <p className="text-sm text-slate-500 mb-4">Try adjusting your search filters</p>
                <Button onClick={clearFilters} variant="outline" className="rounded-sm border-slate-300">Clear Filters</Button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="vehicle-results-grid">
                  {vehicles.map(v => (
                    <VehicleCard
                      key={v.id}
                      vehicle={v}
                      onCompareToggle={toggleCompare}
                      isInCompare={compareList.some(c => c.id === v.id)}
                    />
                  ))}
                </div>

                {/* Pagination */}
                {pages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-8" data-testid="pagination">
                    <Button
                      variant="outline"
                      size="icon"
                      className="rounded-sm border-slate-300"
                      disabled={filters.page <= 1}
                      onClick={() => setFilter('page', String(filters.page - 1))}
                      data-testid="prev-page-btn"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    {[...Array(Math.min(pages, 5))].map((_, i) => {
                      const pageNum = i + 1;
                      return (
                        <Button
                          key={pageNum}
                          variant={filters.page === pageNum ? 'default' : 'outline'}
                          size="icon"
                          className={`rounded-sm ${filters.page === pageNum ? 'bg-slate-950 text-white' : 'border-slate-300'}`}
                          onClick={() => setFilter('page', String(pageNum))}
                        >
                          {pageNum}
                        </Button>
                      );
                    })}
                    <Button
                      variant="outline"
                      size="icon"
                      className="rounded-sm border-slate-300"
                      disabled={filters.page >= pages}
                      onClick={() => setFilter('page', String(filters.page + 1))}
                      data-testid="next-page-btn"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Compare Bar */}
      {compareList.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-slate-950 text-white z-40 py-4 px-4 sm:px-6" data-testid="compare-bar">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium">Compare ({compareList.length}/4):</span>
              <div className="flex gap-2">
                {compareList.map(v => (
                  <span key={v.id} className="inline-flex items-center gap-1 bg-white/10 border border-white/20 rounded-sm px-2 py-1 text-xs">
                    {v.make} {v.model}
                    <button onClick={() => toggleCompare(v)}>
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
            <Button
              className="bg-red-600 hover:bg-red-700 rounded-sm text-sm"
              disabled={compareList.length < 2}
              onClick={() => {
                const ids = compareList.map(v => v.id).join(',');
                window.location.href = `/compare?ids=${ids}`;
              }}
              data-testid="compare-now-btn"
            >
              Compare Now
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { vehicleAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Plus, X, Check, Minus, MapPin, Fuel, Settings2, Calendar, Gauge, Palette, DoorOpen, Car } from 'lucide-react';

export default function ComparePage() {
  const [searchParams] = useSearchParams();
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [allVehicles, setAllVehicles] = useState([]);
  const [selectedId, setSelectedId] = useState('');

  useEffect(() => {
    const ids = searchParams.get('ids');
    if (ids) {
      const idList = ids.split(',');
      setLoading(true);
      vehicleAPI.compare(idList).then(r => {
        setVehicles(r.data);
        setLoading(false);
      }).catch(() => setLoading(false));
    }
  }, [searchParams]);

  useEffect(() => {
    vehicleAPI.search({ limit: 50 }).then(r => setAllVehicles(r.data.vehicles)).catch(() => {});
  }, []);

  const addVehicle = () => {
    if (!selectedId || vehicles.length >= 4) return;
    const v = allVehicles.find(v => v.id === selectedId);
    if (v && !vehicles.find(veh => veh.id === v.id)) {
      setVehicles(prev => [...prev, v]);
      setSelectedId('');
    }
  };

  const removeVehicle = (id) => {
    setVehicles(prev => prev.filter(v => v.id !== id));
  };

  const formatPrice = (p) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(p);
  const formatMileage = (m) => new Intl.NumberFormat('en-GB').format(m);

  const specs = [
    { key: 'price', label: 'Price', icon: Car, format: (v) => formatPrice(v.price) },
    { key: 'year', label: 'Year', icon: Calendar, format: (v) => v.year },
    { key: 'mileage', label: 'Mileage', icon: Gauge, format: (v) => `${formatMileage(v.mileage)} mi` },
    { key: 'fuel_type', label: 'Fuel Type', icon: Fuel, format: (v) => v.fuel_type },
    { key: 'transmission', label: 'Transmission', icon: Settings2, format: (v) => v.transmission },
    { key: 'engine', label: 'Engine', icon: Settings2, format: (v) => v.engine },
    { key: 'body_type', label: 'Body Type', icon: Car, format: (v) => v.body_type },
    { key: 'color', label: 'Color', icon: Palette, format: (v) => v.color },
    { key: 'doors', label: 'Doors', icon: DoorOpen, format: (v) => v.doors },
    { key: 'location', label: 'Location', icon: MapPin, format: (v) => v.location },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pt-16" data-testid="compare-page">
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="text-2xl sm:text-3xl tracking-tight font-bold text-slate-900 mb-2">Compare Vehicles</h1>
          <p className="text-sm text-slate-500">Compare up to 4 vehicles side by side</p>

          {vehicles.length < 4 && (
            <div className="flex items-center gap-3 mt-6">
              <Select value={selectedId} onValueChange={setSelectedId}>
                <SelectTrigger className="w-[280px] rounded-sm border-slate-300" data-testid="compare-add-select">
                  <SelectValue placeholder="Add a vehicle to compare" />
                </SelectTrigger>
                <SelectContent>
                  {allVehicles
                    .filter(v => !vehicles.find(veh => veh.id === v.id))
                    .map(v => (
                      <SelectItem key={v.id} value={v.id}>{v.make} {v.model} ({v.year})</SelectItem>
                    ))}
                </SelectContent>
              </Select>
              <Button onClick={addVehicle} className="bg-red-600 hover:bg-red-700 text-white rounded-sm" data-testid="compare-add-btn">
                <Plus className="h-4 w-4 mr-1" /> Add
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {vehicles.length === 0 ? (
          <div className="text-center py-20" data-testid="compare-empty">
            <p className="text-lg font-bold text-slate-900 mb-2">No vehicles to compare</p>
            <p className="text-sm text-slate-500 mb-4">Search for vehicles and add them to compare</p>
            <Link to="/search">
              <Button className="bg-red-600 hover:bg-red-700 text-white rounded-sm">Browse Vehicles</Button>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              {/* Vehicle headers */}
              <thead>
                <tr>
                  <th className="w-40 p-4 text-left align-top" />
                  {vehicles.map(v => (
                    <th key={v.id} className="p-4 text-left align-top min-w-[200px]">
                      <div className="relative bg-white border border-slate-200 rounded-sm overflow-hidden">
                        <button
                          onClick={() => removeVehicle(v.id)}
                          className="absolute top-2 right-2 z-10 w-6 h-6 bg-white rounded-full flex items-center justify-center shadow-sm hover:bg-red-50"
                          data-testid={`compare-remove-${v.id}`}
                        >
                          <X className="h-3 w-3 text-slate-600" />
                        </button>
                        <div className="aspect-[16/10] overflow-hidden">
                          <img
                            src={v.images?.[0] || 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=400'}
                            alt={`${v.make} ${v.model}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-3">
                          <Link to={`/vehicles/${v.id}`} className="text-sm font-bold text-slate-900 hover:text-red-600 transition-colors">
                            {v.make} {v.model}
                          </Link>
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {specs.map((spec, i) => (
                  <tr key={spec.key} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                    <td className="p-4 text-xs tracking-[0.1em] uppercase font-bold text-slate-500 flex items-center gap-2">
                      <spec.icon className="h-4 w-4" /> {spec.label}
                    </td>
                    {vehicles.map(v => (
                      <td key={v.id} className="p-4 text-sm font-medium text-slate-900">
                        {spec.format(v)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

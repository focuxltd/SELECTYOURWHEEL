import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { MapPin, Fuel, Settings2, Calendar, Heart } from 'lucide-react';

export default function VehicleCard({ vehicle, onCompareToggle, isInCompare, onSave, isSaved }) {
  const formatPrice = (p) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(p);
  const formatMileage = (m) => new Intl.NumberFormat('en-GB').format(m);

  return (
    <div
      className="bg-white border border-slate-200 rounded-sm overflow-hidden group transition-all duration-200 hover:shadow-lg hover:-translate-y-1"
      data-testid={`vehicle-card-${vehicle.id}`}
    >
      {/* Image */}
      <div className="relative overflow-hidden aspect-[16/10]">
        <Link to={`/vehicles/${vehicle.id}`}>
          <img
            src={vehicle.images?.[0] || 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800'}
            alt={`${vehicle.make} ${vehicle.model}`}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        </Link>
        {vehicle.featured && (
          <Badge className="absolute top-3 left-3 bg-red-600 text-white border-0 rounded-sm text-xs">
            Featured
          </Badge>
        )}
        {onSave && (
          <button
            onClick={(e) => { e.preventDefault(); onSave(vehicle.id); }}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center transition-all duration-200 hover:bg-white"
            data-testid={`save-vehicle-${vehicle.id}`}
          >
            <Heart className={`h-4 w-4 ${isSaved ? 'fill-red-600 text-red-600' : 'text-slate-600'}`} />
          </button>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <Link to={`/vehicles/${vehicle.id}`} className="block">
          <h3 className="text-lg font-bold text-slate-950 tracking-tight mb-1 hover:text-red-600 transition-colors">
            {vehicle.make} {vehicle.model}
          </h3>
        </Link>
        <p className="text-2xl font-black text-slate-950 tracking-tight mb-3">
          {formatPrice(vehicle.price)}
        </p>

        <div className="grid grid-cols-2 gap-2 text-sm text-slate-500">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" />
            <span>{vehicle.year}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Settings2 className="h-3.5 w-3.5" />
            <span>{formatMileage(vehicle.mileage)} mi</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Fuel className="h-3.5 w-3.5" />
            <span>{vehicle.fuel_type}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" />
            <span>{vehicle.location}</span>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs text-slate-400">{vehicle.transmission}</span>
          {onCompareToggle && (
            <button
              onClick={() => onCompareToggle(vehicle)}
              className={`text-xs font-medium px-2 py-1 rounded-sm transition-colors ${
                isInCompare
                  ? 'bg-red-50 text-red-600 border border-red-200'
                  : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
              data-testid={`compare-toggle-${vehicle.id}`}
            >
              {isInCompare ? 'Remove' : '+ Compare'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

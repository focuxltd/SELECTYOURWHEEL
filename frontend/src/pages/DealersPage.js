import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dealerAPI } from '@/lib/api';
import { MapPin, Phone } from 'lucide-react';

export default function DealersPage() {
  const [dealers, setDealers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dealerAPI.list().then(r => {
      setDealers(r.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const profileImages = [
    'https://images.unsplash.com/photo-1629507208649-70919ca33793?w=200',
    'https://images.unsplash.com/photo-1629507313712-f21468afdf2e?w=200',
  ];

  return (
    <div className="min-h-screen bg-slate-50 pt-16" data-testid="dealers-page">
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="text-2xl sm:text-3xl tracking-tight font-bold text-slate-900">Our Dealers</h1>
          <p className="text-sm text-slate-500 mt-1">Trusted dealerships across the UK</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-sm p-6 animate-pulse">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-slate-200 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-200 rounded w-3/4" />
                    <div className="h-3 bg-slate-200 rounded w-1/2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="dealers-grid">
            {dealers.map((dealer, i) => (
              <div
                key={dealer.email}
                className="bg-white border border-slate-200 rounded-sm p-6 hover:shadow-lg hover:-translate-y-1 transition-all duration-200"
                data-testid={`dealer-card-${i}`}
              >
                <div className="flex items-center gap-4 mb-4">
                  <img
                    src={profileImages[i % profileImages.length]}
                    alt={dealer.name}
                    className="w-14 h-14 rounded-full object-cover"
                  />
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{dealer.dealer_name || dealer.name}</h3>
                    <p className="text-sm text-slate-500">{dealer.name}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {dealer.location && (
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <MapPin className="h-4 w-4 flex-shrink-0" />
                      <span>{dealer.location}</span>
                    </div>
                  )}
                  {dealer.phone && (
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <Phone className="h-4 w-4 flex-shrink-0" />
                      <span>{dealer.phone}</span>
                    </div>
                  )}
                </div>
                <Link
                  to={`/search?location=${dealer.location || ''}`}
                  className="mt-4 inline-block text-sm font-medium text-red-600 hover:text-red-700"
                >
                  View vehicles &rarr;
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

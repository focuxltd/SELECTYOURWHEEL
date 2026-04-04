import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { vehicleAPI, enquiryAPI, savedAPI } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { MapPin, Fuel, Settings2, Calendar, Heart, Phone, Mail, ChevronLeft, Gauge, Palette, DoorOpen, Car } from 'lucide-react';

export default function VehicleDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [isSaved, setIsSaved] = useState(false);
  const [enquiryForm, setEnquiryForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    vehicleAPI.getById(id).then(r => {
      if (!cancelled) {
        setVehicle(r.data);
        setLoading(false);
      }
    }).catch(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [id]);

  const formatPrice = (p) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(p);
  const formatMileage = (m) => new Intl.NumberFormat('en-GB').format(m);

  const handleSave = async () => {
    if (!user || user === false) { toast.error('Please sign in to save vehicles'); return; }
    try {
      const { data } = await savedAPI.toggle(id);
      setIsSaved(data.saved);
      toast.success(data.saved ? 'Vehicle saved' : 'Vehicle removed from saved');
    } catch { toast.error('Failed to save vehicle'); }
  };

  const handleEnquiry = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await enquiryAPI.create({ ...enquiryForm, vehicle_id: id });
      toast.success('Enquiry sent successfully! The dealer will contact you soon.');
      setEnquiryForm({ name: '', email: '', phone: '', message: '' });
    } catch { toast.error('Failed to send enquiry'); }
    finally { setSending(false); }
  };

  if (loading) return (
    <div className="min-h-screen bg-slate-50 pt-16 flex items-center justify-center">
      <div className="animate-pulse text-slate-500">Loading...</div>
    </div>
  );

  if (!vehicle) return (
    <div className="min-h-screen bg-slate-50 pt-16 flex items-center justify-center">
      <div className="text-center">
        <p className="text-lg font-bold text-slate-900 mb-2">Vehicle not found</p>
        <Link to="/search"><Button variant="outline" className="rounded-sm">Back to search</Button></Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 pt-16" data-testid="vehicle-detail-page">
      {/* Breadcrumb */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Link to="/search" className="hover:text-slate-900 flex items-center gap-1">
              <ChevronLeft className="h-4 w-4" /> Back to search
            </Link>
            <span>/</span>
            <span>{vehicle.make}</span>
            <span>/</span>
            <span className="text-slate-900">{vehicle.model}</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: Images + Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Main Image */}
            <div className="bg-white border border-slate-200 rounded-sm overflow-hidden" data-testid="vehicle-gallery">
              <div className="aspect-[16/9] overflow-hidden">
                <img
                  src={vehicle.images?.[activeImage] || 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800'}
                  alt={`${vehicle.make} ${vehicle.model}`}
                  className="w-full h-full object-cover"
                />
              </div>
              {vehicle.images?.length > 1 && (
                <div className="flex gap-2 p-4">
                  {vehicle.images.map((img, i) => (
                    <button
                      key={`thumb-${img}-${i}`}
                      onClick={() => setActiveImage(i)}
                      className={`w-20 h-14 rounded-sm overflow-hidden border-2 transition-all ${
                        i === activeImage ? 'border-red-600' : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Vehicle Info Tabs */}
            <Tabs defaultValue="overview" className="bg-white border border-slate-200 rounded-sm">
              <TabsList className="w-full justify-start border-b border-slate-200 bg-transparent rounded-none p-0 h-auto">
                <TabsTrigger value="overview" className="rounded-none border-b-2 border-transparent data-[state=active]:border-red-600 data-[state=active]:bg-transparent data-[state=active]:shadow-none px-6 py-3 text-sm" data-testid="tab-overview">
                  Overview
                </TabsTrigger>
                <TabsTrigger value="specs" className="rounded-none border-b-2 border-transparent data-[state=active]:border-red-600 data-[state=active]:bg-transparent data-[state=active]:shadow-none px-6 py-3 text-sm" data-testid="tab-specs">
                  Specifications
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="p-6">
                <h2 className="text-xl font-bold text-slate-900 tracking-tight mb-4">About this vehicle</h2>
                <p className="text-slate-600 leading-relaxed">{vehicle.description}</p>
              </TabsContent>

              <TabsContent value="specs" className="p-6">
                <h2 className="text-xl font-bold text-slate-900 tracking-tight mb-4">Technical Specifications</h2>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { icon: Car, label: 'Make', value: vehicle.make },
                    { icon: Car, label: 'Model', value: vehicle.model },
                    { icon: Calendar, label: 'Year', value: vehicle.year },
                    { icon: Gauge, label: 'Mileage', value: `${formatMileage(vehicle.mileage)} miles` },
                    { icon: Fuel, label: 'Fuel Type', value: vehicle.fuel_type },
                    { icon: Settings2, label: 'Transmission', value: vehicle.transmission },
                    { icon: Car, label: 'Body Type', value: vehicle.body_type },
                    { icon: Palette, label: 'Color', value: vehicle.color },
                    { icon: Settings2, label: 'Engine', value: vehicle.engine },
                    { icon: DoorOpen, label: 'Doors', value: vehicle.doors },
                    { icon: MapPin, label: 'Location', value: vehicle.location },
                  ].map(spec => (
                    <div key={spec.label} className="flex items-center gap-3 py-3 border-b border-slate-100">
                      <spec.icon className="h-4 w-4 text-slate-400 flex-shrink-0" />
                      <div>
                        <p className="text-xs text-slate-500">{spec.label}</p>
                        <p className="text-sm font-medium text-slate-900">{spec.value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </div>

          {/* Right Sidebar */}
          <div className="space-y-6">
            {/* Price Card */}
            <div className="bg-white border border-slate-200 rounded-sm p-6" data-testid="price-card">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                    {vehicle.make} {vehicle.model}
                  </h1>
                  <p className="text-sm text-slate-500 mt-1">{vehicle.year} &middot; {formatMileage(vehicle.mileage)} miles</p>
                </div>
                <button onClick={handleSave} data-testid="save-vehicle-btn">
                  <Heart className={`h-6 w-6 transition-colors ${isSaved ? 'fill-red-600 text-red-600' : 'text-slate-400 hover:text-red-600'}`} />
                </button>
              </div>

              <p className="text-3xl font-black text-slate-950 tracking-tight mb-4">
                {formatPrice(vehicle.price)}
              </p>

              <div className="flex flex-wrap gap-2 mb-4">
                <Badge variant="secondary" className="rounded-sm text-xs">{vehicle.fuel_type}</Badge>
                <Badge variant="secondary" className="rounded-sm text-xs">{vehicle.transmission}</Badge>
                <Badge variant="secondary" className="rounded-sm text-xs">{vehicle.body_type}</Badge>
              </div>

              <div className="flex items-center gap-2 text-sm text-slate-500">
                <MapPin className="h-4 w-4" />
                <span>{vehicle.location}</span>
              </div>
            </div>

            {/* Dealer Card */}
            <div className="bg-white border border-slate-200 rounded-sm p-6" data-testid="dealer-card">
              <h3 className="text-sm font-bold text-slate-900 mb-3">Dealer Information</h3>
              <p className="text-base font-bold text-slate-900">{vehicle.dealer_name}</p>
              <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
                <MapPin className="h-3.5 w-3.5" /> {vehicle.location}
              </p>
            </div>

            {/* Enquiry Form */}
            <div className="bg-white border border-slate-200 rounded-sm p-6" data-testid="enquiry-form">
              <h3 className="text-sm font-bold text-slate-900 mb-4">Send Enquiry</h3>
              <form onSubmit={handleEnquiry} className="space-y-3">
                <Input
                  placeholder="Your Name"
                  value={enquiryForm.name}
                  onChange={e => setEnquiryForm(p => ({ ...p, name: e.target.value }))}
                  required
                  className="rounded-sm border-slate-300 focus:ring-2 focus:ring-slate-950"
                  data-testid="enquiry-name"
                />
                <Input
                  type="email"
                  placeholder="Email Address"
                  value={enquiryForm.email}
                  onChange={e => setEnquiryForm(p => ({ ...p, email: e.target.value }))}
                  required
                  className="rounded-sm border-slate-300 focus:ring-2 focus:ring-slate-950"
                  data-testid="enquiry-email"
                />
                <Input
                  type="tel"
                  placeholder="Phone Number"
                  value={enquiryForm.phone}
                  onChange={e => setEnquiryForm(p => ({ ...p, phone: e.target.value }))}
                  className="rounded-sm border-slate-300 focus:ring-2 focus:ring-slate-950"
                  data-testid="enquiry-phone"
                />
                <Textarea
                  placeholder={`I'm interested in this ${vehicle.make} ${vehicle.model}...`}
                  value={enquiryForm.message}
                  onChange={e => setEnquiryForm(p => ({ ...p, message: e.target.value }))}
                  required
                  rows={4}
                  className="rounded-sm border-slate-300 focus:ring-2 focus:ring-slate-950"
                  data-testid="enquiry-message"
                />
                <Button
                  type="submit"
                  disabled={sending}
                  className="w-full bg-red-600 hover:bg-red-700 text-white rounded-sm font-bold"
                  data-testid="send-enquiry-btn"
                >
                  {sending ? 'Sending...' : 'Send Enquiry'}
                </Button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

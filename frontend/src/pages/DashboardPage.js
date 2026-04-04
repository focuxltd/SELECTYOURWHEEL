import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { savedAPI, enquiryAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import VehicleCard from '@/components/VehicleCard';
import { Heart, Mail, User, Settings } from 'lucide-react';

export default function DashboardPage() {
  const { user } = useAuth();
  const [savedVehicles, setSavedVehicles] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [savedRes, enquiryRes] = await Promise.all([
          savedAPI.list().catch(() => ({ data: [] })),
          enquiryAPI.list().catch(() => ({ data: [] })),
        ]);
        setSavedVehicles(savedRes.data || []);
        setEnquiries(enquiryRes.data || []);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleUnsave = async (vehicleId) => {
    await savedAPI.toggle(vehicleId).catch(() => {});
    setSavedVehicles(prev => prev.filter(v => v.id !== vehicleId));
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50 pt-16" data-testid="dashboard-page">
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center">
              <User className="h-6 w-6 text-slate-500" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{user.name}</h1>
              <p className="text-sm text-slate-500">{user.email} &middot; {user.role}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs defaultValue="saved">
          <TabsList className="mb-8">
            <TabsTrigger value="saved" className="gap-2" data-testid="dash-tab-saved">
              <Heart className="h-4 w-4" /> Saved Vehicles
            </TabsTrigger>
            <TabsTrigger value="enquiries" className="gap-2" data-testid="dash-tab-enquiries">
              <Mail className="h-4 w-4" /> My Enquiries
            </TabsTrigger>
          </TabsList>

          <TabsContent value="saved">
            {loading ? (
              <p className="text-slate-500">Loading...</p>
            ) : savedVehicles.length === 0 ? (
              <div className="text-center py-16" data-testid="no-saved-vehicles">
                <Heart className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <p className="text-lg font-bold text-slate-900 mb-2">No saved vehicles</p>
                <p className="text-sm text-slate-500">Save vehicles while browsing to see them here</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="saved-vehicles-grid">
                {savedVehicles.map(v => (
                  <VehicleCard key={v.id} vehicle={v} onSave={handleUnsave} isSaved={true} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="enquiries">
            {loading ? (
              <p className="text-slate-500">Loading...</p>
            ) : enquiries.length === 0 ? (
              <div className="text-center py-16" data-testid="no-enquiries">
                <Mail className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <p className="text-lg font-bold text-slate-900 mb-2">No enquiries yet</p>
                <p className="text-sm text-slate-500">Your enquiries to dealers will appear here</p>
              </div>
            ) : (
              <div className="space-y-4" data-testid="enquiries-list">
                {enquiries.map(enq => (
                  <div key={enq.id} className="bg-white border border-slate-200 rounded-sm p-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{enq.vehicle_id ? `Vehicle: ${enq.vehicle_id}` : 'General Enquiry'}</p>
                        <p className="text-sm text-slate-600 mt-1">{enq.message}</p>
                      </div>
                      <span className={`text-xs font-medium px-2 py-1 rounded-sm ${
                        enq.status === 'new' ? 'bg-blue-50 text-blue-600' : 'bg-green-50 text-green-600'
                      }`}>
                        {enq.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-3">{new Date(enq.created_at).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

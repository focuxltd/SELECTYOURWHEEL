import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { dealerAPI, uploadAPI, vehicleAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Car, Mail, Upload, X, Image, Loader2 } from 'lucide-react';

const EMPTY_VEHICLE = {
  make: '', model: '', year: new Date().getFullYear(), price: 0, mileage: 0,
  fuel_type: 'Petrol', transmission: 'Automatic', body_type: 'Saloon',
  location: '', color: '', engine: '', doors: 4, description: '', images: [],
};

function VehicleForm({ initial, onSubmit, onCancel, uploading, setUploading }) {
  const [form, setForm] = useState(initial || EMPTY_VEHICLE);
  const [saving, setSaving] = useState(false);

  const update = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    setUploading(true);
    try {
      const results = [];
      for (const file of files) {
        const { data } = await uploadAPI.image(file);
        const backendUrl = process.env.REACT_APP_BACKEND_URL;
        results.push(`${backendUrl}${data.url}`);
      }
      setForm(p => ({ ...p, images: [...p.images, ...results] }));
      toast.success(`${results.length} image(s) uploaded`);
    } catch (err) {
      toast.error('Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (idx) => {
    setForm(p => ({ ...p, images: p.images.filter((_, i) => i !== idx) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.make || !form.model || !form.price) {
      toast.error('Make, model, and price are required');
      return;
    }
    setSaving(true);
    try {
      await onSubmit(form);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" data-testid="vehicle-form">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Make *</label>
          <Input value={form.make} onChange={e => update('make', e.target.value)} required className="rounded-sm border-slate-300" data-testid="vf-make" placeholder="e.g. BMW" />
        </div>
        <div>
          <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Model *</label>
          <Input value={form.model} onChange={e => update('model', e.target.value)} required className="rounded-sm border-slate-300" data-testid="vf-model" placeholder="e.g. 3 Series" />
        </div>
        <div>
          <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Year</label>
          <Input type="number" value={form.year} onChange={e => update('year', parseInt(e.target.value) || 2024)} className="rounded-sm border-slate-300" data-testid="vf-year" />
        </div>
        <div>
          <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Price (GBP) *</label>
          <Input type="number" value={form.price} onChange={e => update('price', parseInt(e.target.value) || 0)} required className="rounded-sm border-slate-300" data-testid="vf-price" />
        </div>
        <div>
          <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Mileage</label>
          <Input type="number" value={form.mileage} onChange={e => update('mileage', parseInt(e.target.value) || 0)} className="rounded-sm border-slate-300" data-testid="vf-mileage" />
        </div>
        <div>
          <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Fuel Type</label>
          <Select value={form.fuel_type} onValueChange={v => update('fuel_type', v)}>
            <SelectTrigger className="rounded-sm border-slate-300" data-testid="vf-fuel"><SelectValue /></SelectTrigger>
            <SelectContent>
              {['Petrol', 'Diesel', 'Hybrid', 'Electric'].map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Transmission</label>
          <Select value={form.transmission} onValueChange={v => update('transmission', v)}>
            <SelectTrigger className="rounded-sm border-slate-300" data-testid="vf-transmission"><SelectValue /></SelectTrigger>
            <SelectContent>
              {['Automatic', 'Manual'].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Body Type</label>
          <Select value={form.body_type} onValueChange={v => update('body_type', v)}>
            <SelectTrigger className="rounded-sm border-slate-300" data-testid="vf-body"><SelectValue /></SelectTrigger>
            <SelectContent>
              {['Saloon', 'Hatchback', 'SUV', 'Coupe', 'Estate', 'Convertible', 'Van'].map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Location</label>
          <Input value={form.location} onChange={e => update('location', e.target.value)} className="rounded-sm border-slate-300" data-testid="vf-location" placeholder="e.g. London" />
        </div>
        <div>
          <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Color</label>
          <Input value={form.color} onChange={e => update('color', e.target.value)} className="rounded-sm border-slate-300" data-testid="vf-color" />
        </div>
        <div>
          <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Engine</label>
          <Input value={form.engine} onChange={e => update('engine', e.target.value)} className="rounded-sm border-slate-300" data-testid="vf-engine" placeholder="e.g. 2.0L Turbo" />
        </div>
        <div>
          <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Doors</label>
          <Input type="number" value={form.doors} onChange={e => update('doors', parseInt(e.target.value) || 4)} className="rounded-sm border-slate-300" data-testid="vf-doors" />
        </div>
      </div>

      <div>
        <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Description</label>
        <Textarea value={form.description} onChange={e => update('description', e.target.value)} rows={4} className="rounded-sm border-slate-300" data-testid="vf-description" placeholder="Describe the vehicle..." />
      </div>

      {/* Image Upload */}
      <div>
        <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-2 block">Images</label>
        <div className="flex flex-wrap gap-3 mb-3">
          {form.images.map((img, i) => (
            <div key={i} className="relative w-24 h-16 rounded-sm overflow-hidden border border-slate-200 group">
              <img src={img} alt="" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => removeImage(i)}
                className="absolute top-0.5 right-0.5 w-5 h-5 bg-red-600 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="h-3 w-3 text-white" />
              </button>
            </div>
          ))}
          <label className="w-24 h-16 border-2 border-dashed border-slate-300 rounded-sm flex flex-col items-center justify-center cursor-pointer hover:border-red-400 transition-colors" data-testid="vf-image-upload">
            {uploading ? <Loader2 className="h-5 w-5 text-slate-400 animate-spin" /> : (
              <>
                <Upload className="h-4 w-4 text-slate-400" />
                <span className="text-[10px] text-slate-400 mt-0.5">Upload</span>
              </>
            )}
            <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageUpload} disabled={uploading} />
          </label>
        </div>

        {/* Manual URL input */}
        <div className="flex gap-2">
          <Input
            placeholder="Or paste image URL..."
            className="rounded-sm border-slate-300 text-sm"
            data-testid="vf-image-url"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                const url = e.target.value.trim();
                if (url) {
                  setForm(p => ({ ...p, images: [...p.images, url] }));
                  e.target.value = '';
                }
              }
            }}
          />
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={saving} className="bg-red-600 hover:bg-red-700 text-white rounded-sm font-bold" data-testid="vf-submit">
          {saving ? 'Saving...' : initial?.id ? 'Update Vehicle' : 'Add Vehicle'}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} className="rounded-sm border-slate-300" data-testid="vf-cancel">Cancel</Button>
        )}
      </div>
    </form>
  );
}

export default function DealerDashboardPage() {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editVehicle, setEditVehicle] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [uploading, setUploading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [vRes, eRes] = await Promise.all([
        dealerAPI.vehicles().catch(() => ({ data: [] })),
        dealerAPI.enquiries().catch(() => ({ data: [] })),
      ]);
      setVehicles(vRes.data || []);
      setEnquiries(eRes.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleCreate = async (form) => {
    try {
      await dealerAPI.createVehicle(form);
      toast.success('Vehicle added successfully!');
      setShowForm(false);
      fetchData();
    } catch (err) {
      toast.error('Failed to add vehicle');
    }
  };

  const handleUpdate = async (form) => {
    try {
      await dealerAPI.updateVehicle(editVehicle.id, form);
      toast.success('Vehicle updated!');
      setEditVehicle(null);
      fetchData();
    } catch (err) {
      toast.error('Failed to update vehicle');
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await dealerAPI.deleteVehicle(deleteConfirm.id);
      toast.success('Vehicle deleted');
      setDeleteConfirm(null);
      fetchData();
    } catch (err) {
      toast.error('Failed to delete vehicle');
    }
  };

  const formatPrice = (p) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(p);

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50 pt-16" data-testid="dealer-dashboard-page">
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Dealer Dashboard</h1>
              <p className="text-sm text-slate-500 mt-1">{user.dealer_name || user.name} &middot; {user.email}</p>
            </div>
            <Button
              onClick={() => { setShowForm(true); setEditVehicle(null); }}
              className="bg-red-600 hover:bg-red-700 text-white rounded-sm gap-2 font-bold"
              data-testid="add-vehicle-btn"
            >
              <Plus className="h-4 w-4" /> Add Vehicle
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Add/Edit Form */}
        {(showForm || editVehicle) && (
          <div className="bg-white border border-slate-200 rounded-sm p-6 mb-8" data-testid="vehicle-form-section">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight mb-6">
              {editVehicle ? `Edit: ${editVehicle.make} ${editVehicle.model}` : 'Add New Vehicle'}
            </h2>
            <VehicleForm
              initial={editVehicle || EMPTY_VEHICLE}
              onSubmit={editVehicle ? handleUpdate : handleCreate}
              onCancel={() => { setShowForm(false); setEditVehicle(null); }}
              uploading={uploading}
              setUploading={setUploading}
            />
          </div>
        )}

        <Tabs defaultValue="listings">
          <TabsList className="mb-8">
            <TabsTrigger value="listings" className="gap-2" data-testid="dealer-tab-listings">
              <Car className="h-4 w-4" /> My Listings ({vehicles.length})
            </TabsTrigger>
            <TabsTrigger value="enquiries" className="gap-2" data-testid="dealer-tab-enquiries">
              <Mail className="h-4 w-4" /> Enquiries ({enquiries.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="listings">
            {loading ? (
              <p className="text-slate-500">Loading...</p>
            ) : vehicles.length === 0 && !showForm ? (
              <div className="text-center py-16" data-testid="no-dealer-vehicles">
                <Car className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <p className="text-lg font-bold text-slate-900 mb-2">No vehicles yet</p>
                <p className="text-sm text-slate-500 mb-4">Add your first vehicle listing</p>
                <Button onClick={() => setShowForm(true)} className="bg-red-600 hover:bg-red-700 text-white rounded-sm gap-2">
                  <Plus className="h-4 w-4" /> Add Vehicle
                </Button>
              </div>
            ) : (
              <div className="space-y-4" data-testid="dealer-vehicles-list">
                {vehicles.map(v => (
                  <div key={v.id} className="bg-white border border-slate-200 rounded-sm p-4 flex items-center gap-4 hover:shadow-sm transition-shadow" data-testid={`dealer-vehicle-${v.id}`}>
                    <div className="w-28 h-20 rounded-sm overflow-hidden flex-shrink-0 bg-slate-100">
                      {v.images?.[0] ? (
                        <img src={v.images[0]} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Image className="h-6 w-6 text-slate-300" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-bold text-slate-900 truncate">{v.make} {v.model}</h3>
                      <p className="text-sm text-slate-500">{v.year} &middot; {v.fuel_type} &middot; {v.transmission} &middot; {v.location}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-lg font-black text-slate-950">{formatPrice(v.price)}</p>
                      <p className="text-xs text-slate-400">{new Intl.NumberFormat().format(v.mileage)} mi</p>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      <Button
                        variant="outline"
                        size="icon"
                        className="rounded-sm border-slate-300"
                        onClick={() => { setEditVehicle(v); setShowForm(false); }}
                        data-testid={`edit-vehicle-${v.id}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        className="rounded-sm border-red-200 text-red-600 hover:bg-red-50"
                        onClick={() => setDeleteConfirm(v)}
                        data-testid={`delete-vehicle-${v.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="enquiries">
            {loading ? (
              <p className="text-slate-500">Loading...</p>
            ) : enquiries.length === 0 ? (
              <div className="text-center py-16" data-testid="no-dealer-enquiries">
                <Mail className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <p className="text-lg font-bold text-slate-900 mb-2">No enquiries yet</p>
                <p className="text-sm text-slate-500">Enquiries about your vehicles will appear here</p>
              </div>
            ) : (
              <div className="space-y-4" data-testid="dealer-enquiries-list">
                {enquiries.map(enq => (
                  <div key={enq.id} className="bg-white border border-slate-200 rounded-sm p-6" data-testid={`enquiry-${enq.id}`}>
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{enq.name}</p>
                        <p className="text-xs text-slate-500">{enq.email} {enq.phone ? `| ${enq.phone}` : ''}</p>
                      </div>
                      <div className="text-right">
                        <Badge variant="secondary" className="rounded-sm text-xs">{enq.status}</Badge>
                        {enq.vehicle_title && (
                          <p className="text-xs text-slate-500 mt-1">{enq.vehicle_title}</p>
                        )}
                      </div>
                    </div>
                    <p className="text-sm text-slate-600">{enq.message}</p>
                    <p className="text-xs text-slate-400 mt-3">{new Date(enq.created_at).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Vehicle</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {deleteConfirm?.make} {deleteConfirm?.model}? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDeleteConfirm(null)} className="rounded-sm" data-testid="delete-cancel-btn">Cancel</Button>
            <Button onClick={handleDelete} className="bg-red-600 hover:bg-red-700 text-white rounded-sm" data-testid="delete-confirm-btn">Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

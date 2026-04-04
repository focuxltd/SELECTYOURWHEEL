import { useState } from 'react';
import { enquiryAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [sending, setSending] = useState(false);

  const update = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await enquiryAPI.create(form);
      toast.success('Message sent! We\'ll get back to you shortly.');
      setForm({ name: '', email: '', phone: '', message: '' });
    } catch {
      toast.error('Failed to send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-16" data-testid="contact-page">
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="text-2xl sm:text-3xl tracking-tight font-bold text-slate-900">Contact Us</h1>
          <p className="text-sm text-slate-500 mt-1">Get in touch with our team</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Contact Form */}
          <div className="lg:col-span-2">
            <div className="bg-white border border-slate-200 rounded-sm p-8" data-testid="contact-form-card">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight mb-6">Send us a message</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Name</label>
                    <Input
                      value={form.name}
                      onChange={e => update('name', e.target.value)}
                      required
                      placeholder="Your full name"
                      className="rounded-sm border-slate-300 focus:ring-2 focus:ring-slate-950"
                      data-testid="contact-name"
                    />
                  </div>
                  <div>
                    <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Email</label>
                    <Input
                      type="email"
                      value={form.email}
                      onChange={e => update('email', e.target.value)}
                      required
                      placeholder="you@example.com"
                      className="rounded-sm border-slate-300 focus:ring-2 focus:ring-slate-950"
                      data-testid="contact-email"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Phone</label>
                  <Input
                    type="tel"
                    value={form.phone}
                    onChange={e => update('phone', e.target.value)}
                    placeholder="Optional"
                    className="rounded-sm border-slate-300 focus:ring-2 focus:ring-slate-950"
                    data-testid="contact-phone"
                  />
                </div>
                <div>
                  <label className="text-xs tracking-[0.1em] uppercase font-bold text-slate-500 mb-1 block">Message</label>
                  <Textarea
                    value={form.message}
                    onChange={e => update('message', e.target.value)}
                    required
                    rows={6}
                    placeholder="How can we help you?"
                    className="rounded-sm border-slate-300 focus:ring-2 focus:ring-slate-950"
                    data-testid="contact-message"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={sending}
                  className="bg-red-600 hover:bg-red-700 text-white rounded-sm h-11 px-8 font-bold"
                  data-testid="contact-submit-btn"
                >
                  {sending ? 'Sending...' : 'Send Message'}
                </Button>
              </form>
            </div>
          </div>

          {/* Contact Info */}
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-sm p-6">
              <h3 className="text-sm font-bold text-slate-900 mb-4">Get in touch</h3>
              <div className="space-y-4">
                {[
                  { icon: MapPin, label: 'Address', value: 'London, United Kingdom' },
                  { icon: Phone, label: 'Phone', value: '+44 (0) 20 7946 0123' },
                  { icon: Mail, label: 'Email', value: 'hello@selectyourwheel.com' },
                  { icon: Clock, label: 'Hours', value: 'Mon-Fri: 9am - 6pm' },
                ].map(item => (
                  <div key={item.label} className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-slate-50 rounded-sm flex items-center justify-center flex-shrink-0">
                      <item.icon className="h-4 w-4 text-slate-500" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">{item.label}</p>
                      <p className="text-sm font-medium text-slate-900">{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

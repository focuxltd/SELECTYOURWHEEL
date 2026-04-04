import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { vehicleAPI, statsAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import VehicleCard from '@/components/VehicleCard';
import { Search, ArrowRight, Shield, ThumbsUp, TrendingUp } from 'lucide-react';

export default function HomePage() {
  const navigate = useNavigate();
  const [featured, setFeatured] = useState([]);
  const [makes, setMakes] = useState([]);
  const [stats, setStats] = useState({});
  const [searchMake, setSearchMake] = useState('');
  const [searchModel, setSearchModel] = useState('');
  const [models, setModels] = useState([]);

  useEffect(() => {
    vehicleAPI.featured().then(r => setFeatured(r.data)).catch(() => {});
    vehicleAPI.makes().then(r => setMakes(r.data)).catch(() => {});
    statsAPI.get().then(r => setStats(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (searchMake) {
      vehicleAPI.models(searchMake).then(r => setModels(r.data)).catch(() => {});
    } else {
      setModels([]);
      setSearchModel('');
    }
  }, [searchMake]);

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (searchMake) params.set('make', searchMake);
    if (searchModel) params.set('model', searchModel);
    navigate(`/search?${params.toString()}`);
  };

  const popularMakes = ['BMW', 'Mercedes-Benz', 'Audi', 'Toyota', 'Volkswagen', 'Ford', 'Tesla', 'Range Rover'];

  return (
    <div data-testid="home-page">
      {/* Hero Section */}
      <section className="relative min-h-[85vh] flex items-center overflow-hidden bg-slate-950">
        <div className="absolute inset-0">
          <img
            src="https://static.prod-images.emergentagent.com/jobs/4d010a82-8dcf-493f-a586-70fbfea2820f/images/8975d7cd22959c557ede8b8e2fb500bfe510c7ccee0e14876c9e928f1a779e14.png"
            alt="Modern sports car"
            className="w-full h-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/80 to-transparent" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-32 w-full">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.15em] uppercase font-bold text-red-500 mb-4 animate-fade-up">
              selectyourwheel.com
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl tracking-tighter font-black text-white mb-6 animate-fade-up stagger-1">
              Find your perfect<br />drive today
            </h1>
            <p className="text-lg text-slate-300 mb-10 leading-relaxed animate-fade-up stagger-2">
              Browse thousands of quality vehicles from trusted dealers across the UK. Your next car is just a search away.
            </p>

            {/* Search Box */}
            <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-sm p-6 animate-fade-up stagger-3" data-testid="hero-search-box">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Select value={searchMake} onValueChange={setSearchMake}>
                  <SelectTrigger className="bg-white border-0 text-slate-950 h-12 rounded-sm" data-testid="hero-make-select">
                    <SelectValue placeholder="Any Make" />
                  </SelectTrigger>
                  <SelectContent>
                    {makes.map(m => (
                      <SelectItem key={m} value={m}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={searchModel} onValueChange={setSearchModel} disabled={!searchMake}>
                  <SelectTrigger className="bg-white border-0 text-slate-950 h-12 rounded-sm" data-testid="hero-model-select">
                    <SelectValue placeholder="Any Model" />
                  </SelectTrigger>
                  <SelectContent>
                    {models.map(m => (
                      <SelectItem key={m} value={m}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Button
                  onClick={handleSearch}
                  className="bg-red-600 hover:bg-red-700 text-white h-12 rounded-sm font-bold text-sm"
                  data-testid="hero-search-btn"
                >
                  <Search className="mr-2 h-4 w-4" />
                  Search Cars
                </Button>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {popularMakes.slice(0, 5).map(m => (
                  <button
                    key={m}
                    onClick={() => navigate(`/search?make=${m}`)}
                    className="text-xs text-white/70 hover:text-white border border-white/20 rounded-sm px-3 py-1.5 transition-colors"
                    data-testid={`quick-make-${m.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="bg-white border-b border-slate-200" data-testid="stats-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-3 gap-8 text-center">
            <div>
              <p className="text-3xl font-black text-slate-950 tracking-tight">{stats.total_vehicles || 0}+</p>
              <p className="text-sm text-slate-500 mt-1">Vehicles Listed</p>
            </div>
            <div>
              <p className="text-3xl font-black text-slate-950 tracking-tight">{stats.total_dealers || 0}+</p>
              <p className="text-sm text-slate-500 mt-1">Trusted Dealers</p>
            </div>
            <div>
              <p className="text-3xl font-black text-slate-950 tracking-tight">{stats.total_makes || 0}+</p>
              <p className="text-sm text-slate-500 mt-1">Car Makes</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Vehicles */}
      <section className="py-20 md:py-32 bg-slate-50" data-testid="featured-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-12">
            <div>
              <p className="text-xs tracking-[0.15em] uppercase font-bold text-slate-500 mb-2">Curated for you</p>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl tracking-tight font-bold text-slate-900">
                Featured Vehicles
              </h2>
            </div>
            <Link to="/search" className="hidden sm:flex items-center gap-1 text-sm font-medium text-red-600 hover:text-red-700 transition-colors">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {featured.slice(0, 8).map((v, i) => (
              <div key={v.id} className={`animate-fade-up stagger-${(i % 4) + 1}`}>
                <VehicleCard vehicle={v} />
              </div>
            ))}
          </div>

          <div className="mt-8 text-center sm:hidden">
            <Link to="/search">
              <Button variant="outline" className="rounded-sm border-slate-300">View all vehicles</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Browse by Make */}
      <section className="py-20 md:py-32 bg-white" data-testid="browse-makes-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="text-xs tracking-[0.15em] uppercase font-bold text-slate-500 mb-2">Popular brands</p>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl tracking-tight font-bold text-slate-900">
              Browse by Make
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
            {popularMakes.map((make) => (
              <Link
                key={make}
                to={`/search?make=${make}`}
                className="bg-slate-50 border border-slate-200 rounded-sm p-4 text-center hover:shadow-lg hover:-translate-y-1 transition-all duration-200"
                data-testid={`make-tile-${make.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <p className="text-sm font-bold text-slate-900">{make}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="py-20 md:py-32 bg-slate-50" data-testid="why-us-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <p className="text-xs tracking-[0.15em] uppercase font-bold text-slate-500 mb-2">Why SelectYourWheel</p>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl tracking-tight font-bold text-slate-900">
              The smarter way to find your car
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: Shield, title: 'Verified Dealers', desc: 'Every dealer on our platform is vetted and verified for your peace of mind.' },
              { icon: ThumbsUp, title: 'Quality Assured', desc: 'All vehicles undergo thorough checks before listing. No surprises.' },
              { icon: TrendingUp, title: 'Best Prices', desc: 'Compare prices across dealers to ensure you get the best deal.' },
            ].map((item, i) => (
              <div key={item.title} className={`bg-white border border-slate-200 rounded-sm p-8 animate-fade-up stagger-${i + 1}`}>
                <div className="w-12 h-12 bg-red-50 rounded-sm flex items-center justify-center mb-6">
                  <item.icon className="h-6 w-6 text-red-600" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 tracking-tight mb-3">{item.title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 md:py-32 bg-slate-950" data-testid="cta-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl tracking-tight font-bold text-white mb-6">
            Ready to sell your vehicle?
          </h2>
          <p className="text-slate-400 mb-8 max-w-lg mx-auto">
            Join our network of trusted dealers and reach thousands of buyers across the UK.
          </p>
          <Link to="/register">
            <Button className="bg-red-600 hover:bg-red-700 text-white rounded-sm h-12 px-8 font-bold text-sm" data-testid="cta-register-btn">
              Register as a Dealer
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}

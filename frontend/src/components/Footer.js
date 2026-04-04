import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-slate-950 text-white" data-testid="main-footer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <img src="https://customer-assets.emergentagent.com/job_car-finder-88/artifacts/m0jvii0y_logo.png" alt="SelectYourWheel.com" className="h-10 w-auto" />
            </div>
            <p className="text-slate-400 text-sm leading-relaxed">
              Your trusted platform for buying and selling quality vehicles across the UK.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs tracking-[0.15em] uppercase font-bold text-slate-500 mb-4">Browse</h4>
            <ul className="space-y-2">
              {['Search Cars', 'Featured Vehicles', 'Compare Cars', 'Dealers'].map((item) => (
                <li key={item}>
                  <Link
                    to={item === 'Search Cars' ? '/search' : item === 'Featured Vehicles' ? '/search' : item === 'Compare Cars' ? '/compare' : '/dealers'}
                    className="text-slate-400 hover:text-white text-sm transition-colors duration-200"
                  >
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="text-xs tracking-[0.15em] uppercase font-bold text-slate-500 mb-4">Support</h4>
            <ul className="space-y-2">
              {['Contact Us', 'FAQs', 'Privacy Policy', 'Terms of Service'].map((item) => (
                <li key={item}>
                  <Link
                    to={item === 'Contact Us' ? '/contact' : '#'}
                    className="text-slate-400 hover:text-white text-sm transition-colors duration-200"
                  >
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Sell */}
          <div>
            <h4 className="text-xs tracking-[0.15em] uppercase font-bold text-slate-500 mb-4">Sell with us</h4>
            <ul className="space-y-2">
              <li><Link to="/register" className="text-slate-400 hover:text-white text-sm transition-colors duration-200">Dealer Registration</Link></li>
              <li><Link to="/login" className="text-slate-400 hover:text-white text-sm transition-colors duration-200">Dealer Login</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-slate-500 text-sm">
            &copy; {new Date().getFullYear()} SelectYourWheel.com. All rights reserved.
          </p>
          <p className="text-slate-500 text-sm">selectyourwheel.com</p>
        </div>
      </div>
    </footer>
  );
}

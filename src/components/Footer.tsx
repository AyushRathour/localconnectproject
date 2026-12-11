import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { BrandLogo } from './Navbar';

const FOOTER_CATEGORIES = [
  'Electrician',
  'Plumber',
  'Carpenter',
  'Home Cleaning',
  'AC Repair',
  'Painter',
  'Appliance Repair',
  'Tutor',
];

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50 text-slate-600">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <BrandLogo />
            <p className="text-sm leading-relaxed text-slate-600">
              Find trusted local professionals for home maintenance, repairs, and everyday services.
              Compare profiles, verify credentials, and book directly with transparent pricing.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Quick Links</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="hover:text-blue-600 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-blue-600 transition-colors">
                  Explore Services
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-blue-600 transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-blue-600 transition-colors">
                  Contact Support
                </Link>
              </li>
              <li>
                <Link to="/register?role=provider" className="hover:text-blue-600 transition-colors">
                  Join as a Provider
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Service Categories</h3>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              {FOOTER_CATEGORIES.map((cat) => (
                <li key={cat}>
                  <Link
                    to={`/services?category=${encodeURIComponent(cat)}`}
                    className="hover:text-blue-600 transition-colors"
                  >
                    {cat}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Contact Information</h3>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                <span>400 Congress Ave, Suite 200, Austin, TX 78701</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                <span>+1 (512) 555-0100</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                <span>support@localconnect.example</span>
              </li>
            </ul>
            <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-slate-500">
              <Link to="/about#verification" className="hover:text-slate-900 transition-colors">
                Verification Process
              </Link>
              <span aria-hidden="true">·</span>
              <Link to="/about#faq" className="hover:text-slate-900 transition-colors">
                FAQ
              </Link>
              <span aria-hidden="true">·</span>
              <Link to="/contact" className="hover:text-slate-900 transition-colors">
                Help Desk
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-200 pt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs text-slate-500">
          <p>© {new Date().getFullYear()} LocalConnect. All rights reserved.</p>
          <p>Transparent local service bookings — cash or payment upon service completion.</p>
        </div>
      </div>
    </footer>
  );
}

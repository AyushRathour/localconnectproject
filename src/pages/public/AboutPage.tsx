import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ChevronDown, Lock, ShieldCheck, Users } from 'lucide-react';

const FAQS = [
  {
    q: 'How does LocalConnect verify service providers?',
    a: 'Service providers submit their legal details, trade experience, service address, and supporting identity or licensing documents through their dashboard. Documents are stored privately and reviewed manually by an administrator. Only approved providers receive the Verified badge.',
  },
  {
    q: 'How do payments work when I book a service?',
    a: 'LocalConnect uses transparent upfront pricing estimates with payment collected upon service completion (cash or direct payment to the provider). You are not charged online when submitting a booking request.',
  },
  {
    q: 'Can I cancel or reschedule a booking?',
    a: 'Yes. Customers can cancel any pending or accepted booking directly from their Customer Dashboard. Once a job is marked in progress or completed, cancellation is locked to protect completed work.',
  },
  {
    q: 'Who can submit a customer review?',
    a: 'Only customers who booked through LocalConnect and had their appointment marked completed can publish a rating and review—limited to one review per completed booking.',
  },
];

export function AboutPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="bg-white">
      <section className="border-b border-slate-200 bg-slate-50 py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Built to Make Hiring Local Professionals Straightforward
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            LocalConnect helps households discover, compare, verify, and book independent local
            service providers—from electricians and plumbers to carpenters, HVAC technicians, and
            tutors—without hidden lead fees or unverified listings.
          </p>
        </div>
      </section>

      <section className="border-b border-slate-200 py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="space-y-2">
              <ShieldCheck className="h-6 w-6 text-blue-600" />
              <h2 className="text-base font-semibold text-slate-900">Manual Verification</h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Providers submit identity and trade documentation directly through their dashboard.
                Only accounts reviewed and approved by an administrator display the Verified badge.
              </p>
            </div>

            <div className="space-y-2">
              <CheckCircle2 className="h-6 w-6 text-blue-600" />
              <h2 className="text-base font-semibold text-slate-900">Honest Reviews</h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Feedback is tied strictly to completed bookings. Customers can rate and review a
                service provider once their appointment is marked completed.
              </p>
            </div>

            <div className="space-y-2">
              <Users className="h-6 w-6 text-blue-600" />
              <h2 className="text-base font-semibold text-slate-900">Direct Accountability</h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Customers see upfront estimates and pay upon completion of the work, while providers
                manage their own schedule, pricing, and service areas.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Verification Transparency Section */}
      <section id="verification" className="border-b border-slate-200 bg-slate-50 py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-blue-600">
            <Lock className="h-4 w-4" />
            <span className="text-xs font-semibold">Trust & Privacy Standard</span>
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            How Provider Verification Works
          </h2>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            Every verified badge on LocalConnect represents an actual review step—never an automatic
            self-claimed checkmark.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="font-mono text-xs font-medium text-blue-600">01</p>
              <h3 className="mt-2 text-sm font-semibold text-slate-900">Document Submission</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Providers submit their legal name, service category, experience, address, and a
                government ID or trade license from their studio.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="font-mono text-xs font-medium text-blue-600">02</p>
              <h3 className="mt-2 text-sm font-semibold text-slate-900">Private Storage</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Verification files are isolated outside public web directories and accessible only
                to the submitting provider and platform administrators.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="font-mono text-xs font-medium text-blue-600">03</p>
              <h3 className="mt-2 text-sm font-semibold text-slate-900">Admin Decision</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                An administrator approves the profile to enable the Verified badge or rejects it
                with actionable feedback so issues can be corrected.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive FAQ Section */}
      <section id="faq" className="py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Frequently Asked Questions
            </h2>
            <div className="mt-6 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-50 transition-colors"
                    >
                      <span className="text-sm font-semibold text-slate-900">{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 text-slate-500 shrink-0 transition-transform duration-150 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm leading-relaxed text-slate-600">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Ready to find a local specialist or list your services?
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Browse active providers in your area or create a free provider account today.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Link
                to="/services"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 whitespace-nowrap"
              >
                Explore Services
              </Link>
              <Link
                to="/register"
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 whitespace-nowrap"
              >
                Register
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

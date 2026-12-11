import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';

interface ContactFormValues {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>();

  const onSubmit = async (values: ContactFormValues) => {
    try {
      const { data } = await api.post('/contact', values);
      toast.success(data.message || 'Message sent successfully.');
      setSubmitted(true);
      reset();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)] py-12">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Contact Support</h1>
          <p className="mt-2 text-sm text-slate-600">
            Have a question about booking a service, provider verification, or your account? Send us
            a message and our support team will respond via email.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
              {submitted ? (
                <div className="py-8 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                  <h2 className="mt-3 text-lg font-semibold text-slate-900">Message Received</h2>
                  <p className="mt-1.5 text-sm text-slate-600">
                    Thank you for reaching out. Your inquiry has been logged and our team will reply
                    shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="mt-5 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
                  <div>
                    <label htmlFor="contact-name" className="block text-sm font-medium text-slate-800">
                      Full Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      {...register('name', {
                        required: 'Please enter your name.',
                        minLength: { value: 2, message: 'Name must be at least 2 characters.' },
                      })}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      placeholder="Your name"
                    />
                    {errors.name && (
                      <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="contact-email" className="block text-sm font-medium text-slate-800">
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      {...register('email', {
                        required: 'Please enter your email address.',
                        pattern: {
                          value: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
                          message: 'Please enter a valid email address.',
                        },
                      })}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      placeholder="you@example.com"
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="contact-subject" className="block text-sm font-medium text-slate-800">
                      Subject
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      {...register('subject', { required: 'Please enter a subject.' })}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      placeholder="Booking inquiry, verification question, or feedback"
                    />
                    {errors.subject && (
                      <p className="mt-1 text-xs text-red-600">{errors.subject.message}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="block text-sm font-medium text-slate-800">
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      {...register('message', {
                        required: 'Please enter your message.',
                        minLength: { value: 10, message: 'Message should be at least 10 characters.' },
                      })}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      placeholder="Tell us how we can help..."
                    />
                    {errors.message && (
                      <p className="mt-1 text-xs text-red-600">{errors.message.message}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex w-full items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors disabled:opacity-60"
                  >
                    {isSubmitting ? 'Sending...' : 'Send Message'}
                  </button>
                </form>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-5">
              <h2 className="text-base font-semibold text-slate-900">Support Channels</h2>
              <div className="flex items-start gap-3 text-sm">
                <Mail className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-slate-900">Email</p>
                  <p className="text-slate-600">support@localconnect.example</p>
                </div>
              </div>
              <div className="flex items-start gap-3 text-sm">
                <Phone className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-slate-900">Phone</p>
                  <p className="text-slate-600 tabular-nums">+1 (512) 555-0100</p>
                  <p className="text-xs text-slate-500 mt-0.5">Mon–Fri, 9:00 AM – 6:00 PM CST</p>
                </div>
              </div>
              <div className="flex items-start gap-3 text-sm">
                <MapPin className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-slate-900">Office</p>
                  <p className="text-slate-600">400 Congress Ave, Suite 200, Austin, TX 78701</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

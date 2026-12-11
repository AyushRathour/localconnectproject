import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Calendar, CheckCircle2, Clock, ShieldCheck, Wallet } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Provider } from '../../types';

interface BookingFormValues {
  serviceName: string;
  bookingDate: string;
  timeSlot: string;
  address: string;
  description: string;
}

const DEFAULT_SLOTS = [
  '08:00 AM - 10:00 AM',
  '10:00 AM - 12:00 PM',
  '12:00 PM - 02:00 PM',
  '02:00 PM - 04:00 PM',
  '04:00 PM - 06:00 PM',
  '06:00 PM - 08:00 PM',
];

export function BookServicePage() {
  const { providerId } = useParams<{ providerId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [provider, setProvider] = useState<Provider | null>(null);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);

  const todayStr = new Date().toISOString().slice(0, 10);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormValues>({
    defaultValues: {
      bookingDate: todayStr,
      address: user?.address || '',
      serviceName: searchParams.get('service') || '',
      timeSlot: '',
      description: '',
    },
  });

  const selectedDate = watch('bookingDate');
  const selectedServiceName = watch('serviceName');
  const selectedTimeSlot = watch('timeSlot');

  useEffect(() => {
    if (!providerId) return;
    api
      .get(`/providers/${providerId}`)
      .then((res) => {
        const prov: Provider = res.data.provider;
        setProvider(prov);
        const preselected = searchParams.get('service');
        if (preselected) {
          setValue('serviceName', preselected);
        } else if (prov.servicesOffered.length > 0) {
          setValue('serviceName', prov.servicesOffered[0].name);
        } else {
          setValue('serviceName', `Standard ${prov.category} Visit`);
        }
      })
      .catch((err) => {
        toast.error(getApiErrorMessage(err, 'Could not load provider details.'));
      })
      .finally(() => setLoading(false));
  }, [providerId, searchParams, setValue]);

  useEffect(() => {
    if (!providerId || !selectedDate) return;
    setSlotsLoading(true);
    api
      .get('/bookings/slots', { params: { providerId, bookingDate: selectedDate } })
      .then((res) => {
        const occupied: string[] = res.data.bookedSlots || [];
        setBookedSlots(occupied);
        if (occupied.includes(selectedTimeSlot)) {
          setValue('timeSlot', '');
        }
      })
      .catch(() => setBookedSlots([]))
      .finally(() => setSlotsLoading(false));
  }, [providerId, selectedDate, selectedTimeSlot, setValue]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-lg border border-slate-200 bg-slate-50" />
      </div>
    );
  }

  if (!provider) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-xl font-semibold text-slate-900">Provider Unavailable</h1>
        <Link
          to="/services"
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white"
        >
          Browse Services
        </Link>
      </div>
    );
  }

  const serviceOptions =
    provider.servicesOffered.length > 0
      ? provider.servicesOffered
      : [
          {
            id: 'base',
            name: `Standard ${provider.category} Visit`,
            description: 'Initial inspection and service visit',
            price: provider.startingPrice,
            duration: '1 hr',
          },
        ];

  const matchedService =
    serviceOptions.find((s) => s.name === selectedServiceName) || serviceOptions[0];

  const onSubmit = async (values: BookingFormValues) => {
    if (!values.timeSlot) {
      toast.error('Please select an available time slot.');
      return;
    }
    try {
      const { data } = await api.post('/bookings', {
        providerId: provider._id,
        serviceName: values.serviceName,
        bookingDate: values.bookingDate,
        timeSlot: values.timeSlot,
        address: values.address,
        description: values.description,
      });
      toast.success('Booking request submitted successfully.');
      navigate(`/customer/bookings/${data.booking._id}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)] py-8">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <Link
          to={`/providers/${provider._id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {provider.user.name}&apos;s profile
        </Link>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
          Book a Service
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Schedule an appointment with {provider.user.name}. Payment is collected upon service
          completion.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Booking Form */}
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-6 space-y-5"
            noValidate
          >
            <div>
              <label htmlFor="book-service" className="block text-sm font-medium text-slate-800">
                Select Service
              </label>
              <select
                id="book-service"
                {...register('serviceName', { required: 'Please select a service.' })}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {serviceOptions.map((srv) => (
                  <option key={srv.id} value={srv.name}>
                    {srv.name} — ${srv.price} ({srv.duration})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="book-date" className="block text-sm font-medium text-slate-800">
                  Preferred Date
                </label>
                <span className="text-xs text-slate-500">
                  Typical hours: {provider.workingHours.start}–{provider.workingHours.end} (
                  {provider.workingHours.days.join(', ')})
                </span>
              </div>
              <input
                id="book-date"
                type="date"
                min={todayStr}
                {...register('bookingDate', { required: 'Please choose a booking date.' })}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none"
              />
              {selectedDate && (() => {
                const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                const d = new Date(`${selectedDate}T00:00:00`);
                const chosenDay = dayNames[d.getDay()];
                if (
                  provider.workingHours.days.length > 0 &&
                  !provider.workingHours.days.includes(chosenDay)
                ) {
                  return (
                    <p className="mt-1.5 text-xs text-amber-700">
                      Note: {provider.user.name} does not typically list {chosenDay} as a regular
                      working day. You can still send the request, or pick one of their regular days.
                    </p>
                  );
                }
                return null;
              })()}
              {errors.bookingDate && (
                <p className="mt-1 text-xs text-red-600">{errors.bookingDate.message}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <span className="block text-sm font-medium text-slate-800">Time Slot</span>
                <span className="text-xs text-slate-500 tabular-nums">
                  {slotsLoading
                    ? 'Checking availability...'
                    : `${DEFAULT_SLOTS.length - bookedSlots.length} of ${DEFAULT_SLOTS.length} slots open`}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {DEFAULT_SLOTS.map((slot) => {
                  const isBooked = bookedSlots.includes(slot);
                  const isSelected = selectedTimeSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={isBooked}
                      onClick={() => setValue('timeSlot', slot, { shouldValidate: true })}
                      className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-xs font-medium tabular-nums transition-colors ${
                        isBooked
                          ? 'border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed line-through'
                          : isSelected
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span>{slot}</span>
                      {isBooked ? <span>Booked</span> : isSelected ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
                    </button>
                  );
                })}
              </div>
              <input
                type="hidden"
                {...register('timeSlot', { required: 'Please choose an available time slot.' })}
              />
              {errors.timeSlot && (
                <p className="mt-1 text-xs text-red-600">{errors.timeSlot.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="book-address" className="block text-sm font-medium text-slate-800">
                Service Address
              </label>
              <input
                id="book-address"
                type="text"
                {...register('address', {
                  required: 'Please provide the service address.',
                  minLength: { value: 5, message: 'Enter a complete street address.' },
                })}
                placeholder="Street address, apartment/unit, city"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              {errors.address && (
                <p className="mt-1 text-xs text-red-600">{errors.address.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="book-desc" className="block text-sm font-medium text-slate-800">
                Description of the Problem
              </label>
              <textarea
                id="book-desc"
                rows={4}
                {...register('description', {
                  required: 'Please describe the issue or work needed.',
                  minLength: { value: 10, message: 'Please provide at least 10 characters of detail.' },
                })}
                placeholder="Describe what needs to be inspected, repaired, or installed..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              {errors.description && (
                <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors disabled:opacity-60"
            >
              {isSubmitting ? 'Submitting Booking...' : 'Confirm Booking Request'}
            </button>
          </form>

          {/* Booking Summary */}
          <aside className="lg:col-span-5">
            <div className="sticky top-24 rounded-lg border border-slate-200 bg-white p-6 space-y-5">
              <h2 className="text-base font-semibold text-slate-900">Booking Summary</h2>

              <div className="border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">{provider.user.name}</p>
                  {provider.verificationStatus === 'approved' && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700">
                      <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
                      Verified
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{provider.category}</p>
              </div>

              <dl className="space-y-3 border-t border-slate-100 pt-4 text-sm">
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-slate-500">Service</dt>
                  <dd className="text-right font-medium text-slate-900">{matchedService.name}</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-slate-500 flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    Date
                  </dt>
                  <dd className="font-medium text-slate-900 tabular-nums">{selectedDate || '—'}</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-slate-500 flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    Time Slot
                  </dt>
                  <dd className="font-medium text-slate-900 tabular-nums">
                    {selectedTimeSlot || 'Not selected'}
                  </dd>
                </div>
              </dl>

              <div className="border-t border-slate-200 pt-4 flex items-center justify-between">
                <span className="text-sm font-medium text-slate-700">Estimated Total</span>
                <span className="text-xl font-bold text-slate-900 tabular-nums">
                  ${matchedService.price}
                </span>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 flex items-start gap-2.5">
                <Wallet className="h-4 w-4 text-slate-600 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-600 leading-relaxed">
                  <p className="font-semibold text-slate-800">Payment on Completion</p>
                  <p className="mt-0.5">
                    No upfront online charge. Pay directly upon completion of the service.
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

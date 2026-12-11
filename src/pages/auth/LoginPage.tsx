import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, Shield } from 'lucide-react';
import toast from 'react-hot-toast';
import { getDashboardPath, useAuth } from '../../context/AuthContext';
import { api, getApiErrorMessage } from '../../services/api';

interface LoginFormValues {
  email: string;
  password: string;
}

interface AdminClaimValues {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export function LoginPage() {
  const { login, setupInitialAdmin, user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get('redirect');

  const [canClaimAdmin, setCanClaimAdmin] = useState(false);
  const [showAdminClaim, setShowAdminClaim] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>();

  const {
    register: registerAdmin,
    handleSubmit: handleAdminSubmit,
    watch: watchAdmin,
    formState: { errors: adminErrors, isSubmitting: isAdminSubmitting },
  } = useForm<AdminClaimValues>({
    defaultValues: { name: 'Platform Administrator' },
  });

  useEffect(() => {
    if (user) {
      navigate(redirectParam || getDashboardPath(user.role), { replace: true });
    }
  }, [user, navigate, redirectParam]);

  useEffect(() => {
    api
      .get('/auth/admin-status')
      .then((res) => {
        setCanClaimAdmin(Boolean(res.data.canClaimInitialAdmin));
      })
      .catch(() => {});
  }, []);

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const signedInUser = await login(values.email, values.password);
      toast.success(`Welcome back, ${signedInUser.name}`);
      const safeRedirect =
        redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')
          ? redirectParam
          : getDashboardPath(signedInUser.role);
      navigate(safeRedirect, { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Invalid email or password.'));
    }
  };

  const onClaimAdmin = async (values: AdminClaimValues) => {
    try {
      const adminUser = await setupInitialAdmin(values.name, values.email, values.password);
      toast.success('Administrator account initialized.');
      navigate(getDashboardPath(adminUser.role), { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sign in to LocalConnect</h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Access your bookings, saved providers, or service dashboard.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-slate-800">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                {...register('email', {
                  required: 'Email address is required.',
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
                    message: 'Please enter a valid email address.',
                  },
                })}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                placeholder="you@example.com"
              />
              {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-800">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  {...register('password', {
                    required: 'Password is required.',
                  })}
                  className="w-full rounded-lg border border-slate-200 py-2.5 pl-3.5 pr-10 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 inline-flex w-full items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors disabled:opacity-60"
            >
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Don&apos;t have an account?{' '}
            <Link
              to={redirectParam ? `/register?redirect=${encodeURIComponent(redirectParam)}` : '/register'}
              className="font-medium text-blue-600 hover:text-blue-700"
            >
              Create an account
            </Link>
          </p>
        </div>

        {/* One-time Initial Admin Bootstrap Form (Only displayed if no admin exists yet) */}
        {canClaimAdmin && (
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Shield className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">First-Run Admin Setup</h2>
                  <p className="mt-0.5 text-xs text-slate-600">
                    No administrator account has been configured yet. Claim the initial admin
                    account once; this setup locks permanently afterward.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAdminClaim((v) => !v)}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
              >
                {showAdminClaim ? 'Hide' : 'Set Up Admin'}
              </button>
            </div>

            {showAdminClaim && (
              <form
                onSubmit={handleAdminSubmit(onClaimAdmin)}
                className="mt-4 space-y-3 border-t border-slate-100 pt-4"
                noValidate
              >
                <div>
                  <label className="block text-xs font-medium text-slate-700">Admin Name</label>
                  <input
                    type="text"
                    {...registerAdmin('name', { required: 'Admin name is required.' })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  {adminErrors.name && (
                    <p className="mt-1 text-xs text-red-600">{adminErrors.name.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">Admin Email</label>
                  <input
                    type="email"
                    {...registerAdmin('email', {
                      required: 'Admin email is required.',
                      pattern: {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
                        message: 'Enter a valid email address.',
                      },
                    })}
                    placeholder="admin@yourdomain.com"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  {adminErrors.email && (
                    <p className="mt-1 text-xs text-red-600">{adminErrors.email.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Admin Password (min 8 chars)
                  </label>
                  <input
                    type="password"
                    {...registerAdmin('password', {
                      required: 'Password is required.',
                      minLength: { value: 8, message: 'Password must be at least 8 characters.' },
                    })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  {adminErrors.password && (
                    <p className="mt-1 text-xs text-red-600">{adminErrors.password.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Confirm Admin Password
                  </label>
                  <input
                    type="password"
                    {...registerAdmin('confirmPassword', {
                      validate: (val) => val === watchAdmin('password') || 'Passwords do not match.',
                    })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  {adminErrors.confirmPassword && (
                    <p className="mt-1 text-xs text-red-600">{adminErrors.confirmPassword.message}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isAdminSubmitting}
                  className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {isAdminSubmitting ? 'Creating Admin...' : 'Initialize Admin Account'}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

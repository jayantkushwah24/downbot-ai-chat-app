import { ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import { AuthField } from './AuthField.jsx';
import { AuthMessage } from './AuthMessage.jsx';

export function RegisterPage() {
  const { register, status, error } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const succeeded = await register({
      name: formData.get('name'),
      email: formData.get('email'),
      password: formData.get('password')
    });

    if (succeeded) {
      navigate('/', { replace: true });
    }
  }

  return (
    <div>
      <p className="text-sm font-medium text-indigo-600 dark:text-indigo-300">Your next chapter</p>
      <h2 className="mt-3 text-3xl font-semibold tracking-[-0.045em] text-[#202747] dark:text-slate-100">Create your account</h2>
      <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">A fresh space for all the things you want to explore.</p>

      <form className="mt-9 space-y-5" onSubmit={handleSubmit}>
        <AuthField label="Your name" name="name" placeholder="What should we call you?" autoComplete="name" minLength={2} maxLength={50} />
        <AuthField label="Email address" name="email" type="email" placeholder="you@example.com" autoComplete="email" />
        <AuthField
          label="Password"
          name="password"
          type="password"
          placeholder="Create a password"
          autoComplete="new-password"
          minLength={8}
          hint="At least 8 characters, including a letter and a number."
        />
        <AuthMessage>{error}</AuthMessage>
        <button
          className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#202747] text-sm font-medium text-white transition hover:bg-[#303b68] focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-indigo-300 dark:text-slate-950 dark:hover:bg-indigo-200 dark:focus:ring-indigo-950"
          type="submit"
          disabled={status === 'loading'}
        >
          {status === 'loading' ? 'Creating account...' : 'Create account'}
          {status !== 'loading' && <ArrowRight size={16} className="transition group-hover:translate-x-0.5" />}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-indigo-600 transition hover:text-indigo-800 dark:text-indigo-300 dark:hover:text-indigo-200">
          Sign in
        </Link>
      </p>
      <p className="mt-10 text-center text-xs leading-5 text-slate-400 dark:text-slate-500">
        Your sign-in is protected with a private, HTTP-only session.
      </p>
    </div>
  );
}

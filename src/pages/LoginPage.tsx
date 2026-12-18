import React, { useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { useWorkplace } from '../context/WorkplaceContext';
import { DEMO_PERSONAS } from '../data/mockWorkplaceData';
import { isSupabaseConfigured } from '../lib/supabase';

export const LoginPage: React.FC = () => {
  const { loginWithSupabase, loginAsDemo } = useWorkplace();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedPersona, setSelectedPersona] = useState(DEMO_PERSONAS[0].id);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSupabaseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const err = await loginWithSupabase(email.trim(), password);
      if (err) setError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#262628] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white p-8 shadow-2xl">
        <div className="mb-6 flex flex-col items-center text-center">
          <img
            src="/logos/OCI_group_logo_white_background.png"
            alt="OCI Group"
            className="mb-4 h-12 w-auto"
          />
          <h1 className="text-xl font-bold text-[#2B2B2B]">Digital Workplace</h1>
          <p className="mt-1 text-sm text-[#4D4D4D]">
            Authenticated internal portal for OCI Group&apos;s six business units
          </p>
        </div>

        {isSupabaseConfigured && (
          <form onSubmit={handleSupabaseSubmit} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4D4D4D]">
                Corporate Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm text-[#2B2B2B] focus:border-[#F15A24] focus:outline-none"
                placeholder="name@ocigroupng.com"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4D4D4D]">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm text-[#2B2B2B] focus:border-[#F15A24] focus:outline-none"
                placeholder="••••••••"
                required
              />
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#F15A24] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#D94A17] disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              {loading ? 'Authenticating...' : 'Sign In to Digital Workplace'}
            </button>

            <p className="text-center text-[11px] text-[#4D4D4D]">
              Accounts are provisioned by your Administrator. First-time users will be prompted
              to change their temporary password and enroll MFA.
            </p>
          </form>
        )}

        <div className="mt-5 border-t border-[#E6E6E6] pt-4">
          <label className="mb-1.5 block text-xs font-semibold text-[#4D4D4D]">
            Preview RBAC Demo Persona
          </label>
          <div className="flex gap-2">
            <select
              value={selectedPersona}
              onChange={(e) => setSelectedPersona(e.target.value)}
              className="flex-1 rounded-lg border border-[#E6E6E6] bg-[#F7F8FA] px-2.5 py-2 text-xs text-[#2B2B2B] focus:border-[#F15A24] focus:outline-none"
            >
              {DEMO_PERSONAS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} — {p.roleLabel}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => loginAsDemo(selectedPersona)}
              className="rounded-lg border border-[#E6E6E6] bg-white px-3 py-2 text-xs font-semibold text-[#2B2B2B] transition hover:border-[#F15A24] hover:text-[#F15A24]"
            >
              Preview
            </button>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-[#E6E6E6] bg-[#F7F8FA] p-3 text-xs text-[#4D4D4D]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#F15A24]" />
          <span>
            Privileged roles require TOTP MFA. Self-registration is disabled by corporate security
            policy.
          </span>
        </div>
      </div>
      <p className="mt-6 text-xs text-[#E6E6E6]/60">
        intranet.ocigroupng.com • Separated from public corporate website
      </p>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { KeyRound, LogOut, ShieldCheck, Smartphone } from 'lucide-react';
import { useWorkplace } from '../context/WorkplaceContext';
import { supabase } from '../lib/supabase';

export const OnboardingSecurityGate: React.FC = () => {
  const { currentUser, completePasswordChange, completeMfaVerification, logout } =
    useWorkplace();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwLoading, setPwLoading] = useState(false);

  // TOTP MFA state
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [mfaError, setMfaError] = useState<string | null>(null);
  const [mfaLoading, setMfaLoading] = useState(false);

  const needsPasswordChange = Boolean(currentUser.mustChangePassword);

  useEffect(() => {
    if (needsPasswordChange || !supabase) return;

    const initMfa = async () => {
      const { data: factorsData } = await supabase!.auth.mfa.listFactors();
      const verifiedFactor = factorsData?.totp?.find((f) => f.status === 'verified');
      if (verifiedFactor) {
        setFactorId(verifiedFactor.id);
        return;
      }

      const { data: enrollData, error: enrollErr } = await supabase!.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'OCI Digital Workplace Authenticator',
      });
      if (!enrollErr && enrollData) {
        setFactorId(enrollData.id);
        setQrCode(enrollData.totp.qr_code);
        setTotpSecret(enrollData.totp.secret);
      } else if (enrollErr) {
        setMfaError(enrollErr.message);
      }
    };

    initMfa();
  }, [needsPasswordChange]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    if (newPassword.length < 10) {
      setPwError('Password must be at least 10 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Passwords do not match.');
      return;
    }
    setPwLoading(true);
    try {
      const err = await completePasswordChange(newPassword);
      if (err) setPwError(err);
    } finally {
      setPwLoading(false);
    }
  };

  const handleMfaVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !factorId) return;
    setMfaError(null);
    setMfaLoading(true);
    try {
      const { data: challengeData, error: challengeErr } =
        await supabase.auth.mfa.challenge({ factorId });
      if (challengeErr || !challengeData) {
        setMfaError(challengeErr?.message || 'Unable to start MFA challenge.');
        return;
      }

      const { error: verifyErr } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challengeData.id,
        code: otpCode.trim(),
      });
      if (verifyErr) {
        setMfaError(verifyErr.message);
        return;
      }

      await completeMfaVerification();
    } finally {
      setMfaLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#262628] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white p-8 shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
          <img
            src="/logos/OCI_group_logo_white_background.png"
            alt="OCI Group"
            className="h-9 w-auto"
          />
          <button
            type="button"
            onClick={() => logout()}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E6E6E6] px-2.5 py-1.5 text-xs font-medium text-[#4D4D4D] hover:bg-gray-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>

        {needsPasswordChange ? (
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div className="flex items-center gap-2.5">
              <KeyRound className="h-5 w-5 text-[#F15A24]" />
              <h1 className="text-lg font-bold text-[#2B2B2B]">
                Change Temporary Password
              </h1>
            </div>
            <p className="text-xs leading-relaxed text-[#4D4D4D]">
              Welcome, <strong>{currentUser.fullName}</strong>. Your account was provisioned by
              an administrator. You must set a new personal password before continuing.
            </p>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4D4D4D]">
                New Password (min 10 characters)
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm focus:border-[#F15A24] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4D4D4D]">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm focus:border-[#F15A24] focus:outline-none"
              />
            </div>

            {pwError && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {pwError}
              </p>
            )}

            <button
              type="submit"
              disabled={pwLoading}
              className="w-full rounded-lg bg-[#F15A24] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#D94A17] disabled:opacity-60"
            >
              {pwLoading ? 'Updating Password...' : 'Save New Password & Continue'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleMfaVerify} className="space-y-4">
            <div className="flex items-center gap-2.5">
              <Smartphone className="h-5 w-5 text-[#F15A24]" />
              <h1 className="text-lg font-bold text-[#2B2B2B]">
                Multi-Factor Authentication (MFA)
              </h1>
            </div>
            <p className="text-xs leading-relaxed text-[#4D4D4D]">
              {qrCode
                ? 'Scan this QR code with Google Authenticator, Authy, or Microsoft Authenticator, then enter the 6-digit code below.'
                : 'Enter the 6-digit verification code from your authenticator app to verify your session.'}
            </p>

            {qrCode && (
              <div className="flex flex-col items-center rounded-xl border border-[#E6E6E6] bg-[#F7F8FA] p-4">
                <img src={qrCode} alt="MFA QR Code" className="h-40 w-40 rounded bg-white p-2" />
                {totpSecret && (
                  <p className="mt-2 text-center font-mono text-[11px] text-[#4D4D4D]">
                    Manual key: {totpSecret}
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4D4D4D]">
                6-Digit Authenticator Code
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="123456"
                required
                className="w-full rounded-lg border border-[#E6E6E6] px-3 py-2 text-center font-mono text-lg tracking-widest focus:border-[#F15A24] focus:outline-none"
              />
            </div>

            {mfaError && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {mfaError}
              </p>
            )}

            <button
              type="submit"
              disabled={mfaLoading || !factorId}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#F15A24] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#D94A17] disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" />
              {mfaLoading ? 'Verifying...' : 'Verify MFA & Enter Workplace'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

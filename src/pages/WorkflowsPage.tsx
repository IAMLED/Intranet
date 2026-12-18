import React, { useState } from 'react';
import {
  ArrowUpRight,
  GitPullRequestArrow,
  Lock,
  Plus,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useWorkplace } from '../context/WorkplaceContext';
import { StatusBadge } from '../components/StatusBadge';

export const ZohoSignPage: React.FC = () => {
  const { signingTransactions, initiateSigning, documents } = useWorkplace();
  const [showNew, setShowNew] = useState(false);
  const [title, setTitle] = useState('');
  const [sourceDoc, setSourceDoc] = useState(documents[0]?.title ?? '');
  const [signerName, setSignerName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !signerName.trim()) return;
    initiateSigning(title.trim(), sourceDoc, signerName.trim());
    setTitle('');
    setSignerName('');
    setShowNew(false);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#2B2B2B]">Digital Signatures — Zoho Sign</h1>
          <p className="text-sm text-[#4D4D4D]">
            Server-side OAuth initiation, verified webhook status sync, and immutable storage in{' '}
            <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">signed-documents</code>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNew((s) => !s)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#F15A24] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#D94A17]"
        >
          <Plus className="h-4 w-4" />
          Initiate Signing
        </button>
      </div>

      {showNew && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-[#F15A24]/30 bg-white p-5 shadow-sm"
        >
          <h2 className="mb-3 text-sm font-bold text-[#2B2B2B]">
            New Zoho Sign Transaction (Server-Side Orchestration)
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Transaction title (e.g., Vendor MSA)"
              required
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm focus:border-[#F15A24] focus:outline-none"
            />
            <select
              value={sourceDoc}
              onChange={(e) => setSourceDoc(e.target.value)}
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
            >
              {documents.map((d) => (
                <option key={d.id} value={d.title}>
                  {d.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={signerName}
              onChange={(e) => setSignerName(e.target.value)}
              placeholder="Designated signer name"
              required
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm focus:border-[#F15A24] focus:outline-none"
            />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNew(false)}
              className="rounded-lg border border-[#E6E6E6] px-3 py-1.5 text-xs font-semibold text-[#4D4D4D]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F15A24] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#D94A17]"
            >
              <Send className="h-3.5 w-3.5" />
              Send via Zoho Sign
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {signingTransactions.map((tx) => (
          <div key={tx.id} className="rounded-xl border border-[#E6E6E6] bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#4D4D4D]">
                    {tx.zohoRequestId}
                  </span>
                  <StatusBadge
                    label={tx.status.replace('_', ' ').toUpperCase()}
                    tone={tx.status === 'completed' ? 'green' : 'gold'}
                  />
                </div>
                <h3 className="mt-1.5 text-base font-bold text-[#2B2B2B]">{tx.title}</h3>
                <p className="text-xs text-[#4D4D4D]">
                  Source: {tx.sourceDocumentTitle} • Initiated by {tx.initiator} • Due {tx.dueDate}
                </p>
              </div>

              {tx.executedObjectPath && (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                  <Lock className="h-3.5 w-3.5" />
                  Executed in signed-documents
                </span>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[#E6E6E6] pt-3 sm:grid-cols-3">
              {tx.signers.map((signer, idx) => (
                <div
                  key={`${tx.id}-${idx}`}
                  className="flex items-center justify-between rounded-lg bg-[#F7F8FA] px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#2B2B2B]">{signer.name}</p>
                    <p className="text-[11px] text-[#4D4D4D]">{signer.role}</p>
                  </div>
                  <StatusBadge
                    label={signer.status}
                    tone={
                      signer.status === 'Signed'
                        ? 'green'
                        : signer.status === 'Viewed'
                          ? 'blue'
                          : 'gold'
                    }
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-[#E6E6E6] bg-white p-4 text-xs text-[#4D4D4D]">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#F15A24]" />
        <span>
          Zoho Sign credentials are never exposed in the browser. Webhook callbacks are verified
          and deduplicated idempotently on the server.
        </span>
      </div>
    </div>
  );
};

export const RamsPage: React.FC = () => {
  const { ramsRequests } = useWorkplace();
  const ramsPortalUrl =
    (import.meta.env.VITE_RAMS_PORTAL_URL as string | undefined) || 'https://rams.ocigroupng.com';

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#2B2B2B]">
            Requests & Approvals — OCI RAMS
          </h1>
          <p className="text-sm text-[#4D4D4D]">
            RAMS remains the authoritative approval engine. The intranet provides status visibility,
            notifications, and authenticated deep links.
          </p>
        </div>
        <a
          href={ramsPortalUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-lg bg-[#F15A24] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#D94A17]"
        >
          Launch RAMS Portal
          <ArrowUpRight className="h-4 w-4" />
        </a>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E6E6E6] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F7F8FA] text-xs font-semibold text-[#4D4D4D] uppercase">
              <tr>
                <th className="px-4 py-3">RAMS Ref</th>
                <th className="px-4 py-3">Request Title</th>
                <th className="px-4 py-3">Current Approver</th>
                <th className="px-4 py-3">Next Action</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Deep Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E6E6]">
              {ramsRequests.map((req) => (
                <tr key={req.id} className="hover:bg-[#F7F8FA]/60">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-[#2B2B2B]">
                    {req.ramsRef}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#2B2B2B]">{req.title}</p>
                    <p className="text-xs text-[#4D4D4D]">
                      {req.category} • Requester: {req.requester}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#2B2B2B]">{req.currentApprover}</td>
                  <td className="px-4 py-3 text-xs text-[#4D4D4D]">{req.nextAction}</td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={req.status}
                      tone={
                        req.status === 'Approved'
                          ? 'green'
                          : req.status === 'Pending Approval'
                            ? 'orange'
                            : 'blue'
                      }
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <a
                      href={req.deepLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E6E6E6] px-3 py-1.5 text-xs font-semibold text-[#2B2B2B] transition hover:border-[#F15A24] hover:text-[#F15A24]"
                    >
                      Open in RAMS
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-[#E6E6E6] bg-white p-4 text-xs text-[#4D4D4D]">
        <GitPullRequestArrow className="h-4 w-4 shrink-0 text-[#F15A24]" />
        <span>
          <strong>Integration Boundary:</strong> The Digital Workplace never bypasses RAMS
          authority rules or self-approves RAMS transactions.
        </span>
      </div>
    </div>
  );
};

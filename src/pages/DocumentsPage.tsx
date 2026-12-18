import React, { useState } from 'react';
import {
  Download,
  FileLock2,
  FolderLock,
  Plus,
  Search,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import { useWorkplace } from '../context/WorkplaceContext';
import { canViewDocument } from '../lib/rbac';
import { StatusBadge } from '../components/StatusBadge';
import type { StorageBucket, WorkplaceDocument } from '../types/workplace';

const BUCKET_CARDS: { id: StorageBucket; purpose: string }[] = [
  { id: 'group-documents', purpose: 'Approved Group policies, SOPs & templates' },
  { id: 'sbu-documents', purpose: 'SBU-scoped operational files' },
  { id: 'hr-confidential', purpose: 'Restricted HR & employee records' },
  { id: 'signed-documents', purpose: 'Immutable Zoho Sign executed files' },
  { id: 'training-resources', purpose: 'Learning & compliance materials' },
  { id: 'temporary-uploads', purpose: 'Quarantine & malware-scan staging' },
];

export const DocumentsPage: React.FC = () => {
  const { currentUser, documents, simulateDocumentUpload, getSignedDocumentUrl, addAuditLog } =
    useWorkplace();
  const [search, setSearch] = useState('');
  const [selectedBucket, setSelectedBucket] = useState<string>('all');
  const [showUpload, setShowUpload] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState('Governance');
  const [uploadClass, setUploadClass] =
    useState<WorkplaceDocument['classification']>('Group-Wide');
  const [signedUrlToast, setSignedUrlToast] = useState<string | null>(null);

  const authorisedDocs = documents.filter((d) =>
    canViewDocument(d, currentUser.role, currentUser.businessUnitId)
  );

  const filteredDocs = authorisedDocs.filter((d) => {
    const matchesBucket = selectedBucket === 'all' || d.bucket === selectedBucket;
    const matchesSearch =
      d.title.toLowerCase().includes(search.toLowerCase()) ||
      d.category.toLowerCase().includes(search.toLowerCase());
    return matchesBucket && matchesSearch;
  });

  const handleDownload = async (doc: WorkplaceDocument) => {
    if (doc.scanStatus !== 'clean') return;
    const signedUrl = await getSignedDocumentUrl(doc);
    await addAuditLog(
      'DOCUMENT_DOWNLOAD',
      `${doc.bucket}/${doc.objectPath} (60s Signed URL)`,
      'Allowed'
    );
    if (signedUrl) {
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    }
    setSignedUrlToast(
      `Issued short-lived (60s) authorised signed URL for "${doc.title}" (${doc.currentVersion}). Audit event logged.`
    );
    setTimeout(() => setSignedUrlToast(null), 4000);
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim()) return;
    simulateDocumentUpload(uploadTitle.trim(), uploadCategory, uploadClass);
    setUploadTitle('');
    setShowUpload(false);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#2B2B2B]">Document & Knowledge Centre</h1>
          <p className="text-sm text-[#4D4D4D]">
            Backed by 6 private Supabase Storage buckets with malware quarantine & RLS enforcement.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowUpload((s) => !s)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#F15A24] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#D94A17]"
        >
          <Plus className="h-4 w-4" />
          Upload Document
        </button>
      </div>

      {signedUrlToast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>{signedUrlToast}</span>
        </div>
      )}

      {showUpload && (
        <form
          onSubmit={handleUploadSubmit}
          className="rounded-xl border border-[#F15A24]/30 bg-white p-5 shadow-sm"
        >
          <div className="mb-3 flex items-center gap-2">
            <UploadCloud className="h-5 w-5 text-[#F15A24]" />
            <h2 className="text-sm font-bold text-[#2B2B2B]">
              Controlled Upload (Stages in temporary-uploads for malware scan)
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <input
              type="text"
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              placeholder="Document title"
              required
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm focus:border-[#F15A24] focus:outline-none"
            />
            <select
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value)}
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
            >
              <option>Governance</option>
              <option>Operations</option>
              <option>Finance</option>
              <option>Legal & Procurement</option>
            </select>
            <select
              value={uploadClass}
              onChange={(e) =>
                setUploadClass(e.target.value as WorkplaceDocument['classification'])
              }
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
            >
              <option value="Group-Wide">Group-Wide</option>
              <option value="SBU-Restricted">SBU-Restricted</option>
              <option value="Confidential HR">Confidential HR</option>
            </select>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowUpload(false)}
              className="rounded-lg border border-[#E6E6E6] px-3 py-1.5 text-xs font-semibold text-[#4D4D4D]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#F15A24] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#D94A17]"
            >
              Upload to Quarantine
            </button>
          </div>
        </form>
      )}

      {/* Private Buckets Overview */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {BUCKET_CARDS.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => setSelectedBucket(selectedBucket === b.id ? 'all' : b.id)}
            className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
              selectedBucket === b.id
                ? 'border-[#F15A24] bg-[#FEF0EB]/50'
                : 'border-[#E6E6E6] bg-white hover:border-[#4D4D4D]/40'
            }`}
          >
            <FolderLock className="mt-0.5 h-4 w-4 shrink-0 text-[#F15A24]" />
            <div>
              <p className="text-xs font-bold text-[#2B2B2B]">{b.id}</p>
              <p className="mt-0.5 text-[11px] text-[#4D4D4D]">{b.purpose}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Filter & Table */}
      <div className="rounded-xl border border-[#E6E6E6] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E6E6] p-4">
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#4D4D4D]/60" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter permission-scoped documents..."
              className="w-full rounded-lg border border-[#E6E6E6] bg-[#F7F8FA] py-1.5 pr-3 pl-9 text-sm focus:border-[#F15A24] focus:bg-white focus:outline-none"
            />
          </div>
          <span className="text-xs text-[#4D4D4D]">
            Showing {filteredDocs.length} of {authorisedDocs.length} authorised records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F7F8FA] text-xs font-semibold text-[#4D4D4D] uppercase">
              <tr>
                <th className="px-4 py-3">Document</th>
                <th className="px-4 py-3">Bucket & Path</th>
                <th className="px-4 py-3">Version</th>
                <th className="px-4 py-3">Scan / Status</th>
                <th className="px-4 py-3 text-right">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E6E6]">
              {filteredDocs.map((doc) => (
                <tr key={doc.id} className="hover:bg-[#F7F8FA]/60">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#2B2B2B]">{doc.title}</p>
                    <p className="text-xs text-[#4D4D4D]">
                      {doc.documentType} • {doc.category} • Owner: {doc.ownerName}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-[#4D4D4D]">
                      <FileLock2 className="h-3.5 w-3.5 text-[#F15A24]" />
                      {doc.bucket}/{doc.objectPath}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-[#2B2B2B]">
                    {doc.currentVersion}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <StatusBadge
                        label={doc.scanStatus === 'clean' ? 'Scan Clean' : 'Quarantine Scan'}
                        tone={doc.scanStatus === 'clean' ? 'green' : 'gold'}
                      />
                      <StatusBadge label={doc.status.replace('_', ' ')} tone="gray" />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      disabled={doc.scanStatus !== 'clean'}
                      onClick={() => handleDownload(doc)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E6E6] px-3 py-1.5 text-xs font-semibold text-[#2B2B2B] transition hover:border-[#F15A24] hover:text-[#F15A24] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Signed URL
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

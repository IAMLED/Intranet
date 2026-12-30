import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileLock2,
  FolderLock,
  History,
  Plus,
  Search,
  ShieldCheck,
  UploadCloud,
  X,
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
  const {
    currentUser,
    documents,
    uploadDocumentFile,
    uploadNewVersion,
    reviewDocument,
    getSignedDocumentUrl,
    addAuditLog,
  } = useWorkplace();

  const [search, setSearch] = useState('');
  const [selectedBucket, setSelectedBucket] = useState<string>('all');
  const [showUpload, setShowUpload] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadType, setUploadType] = useState<WorkplaceDocument['documentType']>('Policy');
  const [uploadCategory, setUploadCategory] = useState('Governance');
  const [uploadClass, setUploadClass] =
    useState<WorkplaceDocument['classification']>('Group-Wide');
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [signedUrlToast, setSignedUrlToast] = useState<string | null>(null);

  // Version & Review drawer state
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [newVersionFile, setNewVersionFile] = useState<File | null>(null);
  const [reviewComments, setReviewComments] = useState('');
  const [drawerBusy, setDrawerBusy] = useState(false);

  const canReview = [
    'super_admin',
    'group_executive',
    'sbu_admin',
    'dept_admin',
    'hr_admin',
    'manager_approver',
  ].includes(currentUser.role);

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

  const activeDoc = authorisedDocs.find((d) => d.id === activeDocId) ?? null;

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
      `Issued short-lived (60s) authorised signed URL for "${doc.title}" (${doc.currentVersion}). Access & audit events logged.`
    );
    setTimeout(() => setSignedUrlToast(null), 4000);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim()) return;
    setUploadError(null);
    setUploadLoading(true);
    try {
      const err = await uploadDocumentFile({
        file: uploadFile,
        title: uploadTitle.trim(),
        category: uploadCategory,
        documentType: uploadType,
        classification: uploadClass,
      });
      if (err) {
        setUploadError(err);
      } else {
        setUploadTitle('');
        setUploadFile(null);
        setShowUpload(false);
        setSignedUrlToast(
          'Document uploaded to temporary-uploads, validated, and promoted to private storage.'
        );
        setTimeout(() => setSignedUrlToast(null), 4000);
      }
    } finally {
      setUploadLoading(false);
    }
  };

  const handleNewVersionUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDoc || !newVersionFile) return;
    setDrawerBusy(true);
    try {
      await uploadNewVersion(activeDoc, newVersionFile);
      setNewVersionFile(null);
    } finally {
      setDrawerBusy(false);
    }
  };

  const handleReview = async (decision: 'approved' | 'changes_requested') => {
    if (!activeDoc) return;
    setDrawerBusy(true);
    try {
      await reviewDocument(activeDoc, decision, reviewComments);
      setReviewComments('');
    } finally {
      setDrawerBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#2B2B2B]">Document & Knowledge Centre</h1>
          <p className="text-sm text-[#4D4D4D]">
            Backed by 6 private Supabase Storage buckets with quarantine validation, immutable
            versioning & RLS enforcement.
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
          className="space-y-4 rounded-xl border border-[#F15A24]/30 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center gap-2">
            <UploadCloud className="h-5 w-5 text-[#F15A24]" />
            <h2 className="text-sm font-bold text-[#2B2B2B]">
              Controlled Upload (Stages in temporary-uploads → Validation → Private Bucket)
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <input
              type="text"
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              placeholder="Document title"
              required
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm md:col-span-2 focus:border-[#F15A24] focus:outline-none"
            />
            <select
              value={uploadType}
              onChange={(e) =>
                setUploadType(e.target.value as WorkplaceDocument['documentType'])
              }
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
            >
              <option value="Policy">Policy</option>
              <option value="SOP">SOP</option>
              <option value="Template">Template</option>
              <option value="Governance">Governance</option>
              <option value="Operations">Operations</option>
              <option value="HR Record">HR Record</option>
            </select>
            <select
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value)}
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
            >
              <option>Governance</option>
              <option>Operations</option>
              <option>Finance</option>
              <option>Legal & Procurement</option>
              <option>Human Resources</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <select
              value={uploadClass}
              onChange={(e) =>
                setUploadClass(e.target.value as WorkplaceDocument['classification'])
              }
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
            >
              <option value="Group-Wide">Group-Wide (group-documents)</option>
              <option value="SBU-Restricted">SBU-Restricted (sbu-documents)</option>
              <option value="Confidential HR">Confidential HR (hr-confidential)</option>
            </select>

            <input
              type="file"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.pptx,.txt,.csv,.png,.jpg,.jpeg"
              onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
              className="rounded-lg border border-[#E6E6E6] bg-[#F7F8FA] px-3 py-1.5 text-xs text-[#4D4D4D] file:mr-3 file:rounded-md file:border-0 file:bg-[#262628] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white"
            />
          </div>

          {uploadError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {uploadError}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowUpload(false)}
              className="rounded-lg border border-[#E6E6E6] px-3 py-1.5 text-xs font-semibold text-[#4D4D4D]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploadLoading}
              className="rounded-lg bg-[#F15A24] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#D94A17] disabled:opacity-60"
            >
              {uploadLoading ? 'Scanning & Promoting...' : 'Upload to Quarantine'}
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
                <th className="px-4 py-3 text-right">Actions</th>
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
                        label={
                          doc.scanStatus === 'clean'
                            ? 'Scan Clean'
                            : doc.scanStatus === 'quarantined'
                              ? 'Quarantined'
                              : 'Quarantine Scan'
                        }
                        tone={
                          doc.scanStatus === 'clean'
                            ? 'green'
                            : doc.scanStatus === 'quarantined'
                              ? 'red'
                              : 'gold'
                        }
                      />
                      <StatusBadge label={doc.status.replace(/_/g, ' ')} tone="gray" />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setActiveDocId(doc.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E6E6E6] px-2.5 py-1.5 text-xs font-semibold text-[#4D4D4D] transition hover:border-[#4D4D4D]"
                      >
                        <History className="h-3.5 w-3.5" />
                        Versions
                      </button>
                      <button
                        type="button"
                        disabled={doc.scanStatus !== 'clean'}
                        onClick={() => handleDownload(doc)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E6E6] px-3 py-1.5 text-xs font-semibold text-[#2B2B2B] transition hover:border-[#F15A24] hover:text-[#F15A24] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Signed URL
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Immutable Version History & Review Modal */}
      {activeDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#E6E6E6] pb-3">
              <div>
                <h2 className="text-lg font-bold text-[#2B2B2B]">{activeDoc.title}</h2>
                <p className="text-xs text-[#4D4D4D]">
                  {activeDoc.classification} • Current: {activeDoc.currentVersion} • Status:{' '}
                  {activeDoc.status.replace(/_/g, ' ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveDocId(null)}
                className="rounded-lg p-1.5 text-[#4D4D4D] hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Version History */}
            <div className="mt-4">
              <h3 className="mb-2 text-xs font-bold tracking-wide text-[#4D4D4D] uppercase">
                Immutable Version History
              </h3>
              <div className="space-y-2">
                {(activeDoc.versions && activeDoc.versions.length > 0
                  ? activeDoc.versions
                  : [
                      {
                        id: 'v-current',
                        documentId: activeDoc.id,
                        versionNumber: activeDoc.currentVersion,
                        bucket: activeDoc.bucket,
                        objectPath: activeDoc.objectPath,
                        originalFilename: activeDoc.objectPath.split('/').pop() || 'document',
                        scanStatus: activeDoc.scanStatus,
                        createdAt: activeDoc.effectiveDate,
                      },
                    ]
                ).map((ver) => (
                  <div
                    key={ver.id}
                    className="flex items-center justify-between rounded-lg border border-[#E6E6E6] bg-[#F7F8FA] px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#2B2B2B]">
                        {ver.versionNumber} — {ver.originalFilename}
                      </p>
                      <p className="font-mono text-[11px] text-[#4D4D4D]">
                        {ver.bucket}/{ver.objectPath}
                      </p>
                    </div>
                    <StatusBadge
                      label={ver.scanStatus}
                      tone={ver.scanStatus === 'clean' ? 'green' : 'gold'}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Upload New Version */}
            <form
              onSubmit={handleNewVersionUpload}
              className="mt-5 rounded-xl border border-[#E6E6E6] p-4"
            >
              <h3 className="mb-2 text-xs font-bold text-[#2B2B2B]">
                Upload New Revision (Preserves Prior Versions)
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="file"
                  required
                  onChange={(e) => setNewVersionFile(e.target.files?.[0] ?? null)}
                  className="flex-1 text-xs text-[#4D4D4D]"
                />
                <button
                  type="submit"
                  disabled={drawerBusy || !newVersionFile}
                  className="rounded-lg bg-[#262628] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4D4D4D] disabled:opacity-50"
                >
                  Upload Revision
                </button>
              </div>
            </form>

            {/* Reviewer Approval Controls */}
            {canReview && (
              <div className="mt-5 rounded-xl border border-[#E6E6E6] bg-[#F7F8FA] p-4">
                <h3 className="mb-2 text-xs font-bold text-[#2B2B2B]">
                  Review & Publication Decision
                </h3>
                <input
                  type="text"
                  value={reviewComments}
                  onChange={(e) => setReviewComments(e.target.value)}
                  placeholder="Optional review comments..."
                  className="mb-3 w-full rounded-lg border border-[#E6E6E6] bg-white px-3 py-2 text-xs focus:border-[#F15A24] focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={drawerBusy}
                    onClick={() => handleReview('changes_requested')}
                    className="rounded-lg border border-[#E6E6E6] bg-white px-3 py-1.5 text-xs font-semibold text-[#4D4D4D] hover:bg-gray-50"
                  >
                    Request Changes
                  </button>
                  <button
                    type="button"
                    disabled={drawerBusy}
                    onClick={() => handleReview('approved')}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#F15A24] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#D94A17]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve & Publish
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

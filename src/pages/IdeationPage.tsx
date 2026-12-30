import React, { useState } from 'react';
import {
  CheckCircle2,
  Lightbulb,
  Plus,
  ThumbsUp,
  XCircle,
} from 'lucide-react';
import { useWorkplace } from '../context/WorkplaceContext';
import { canValidateIdeas, isGroupStrategicLead } from '../lib/rbac';
import { StatusBadge } from '../components/StatusBadge';
import type { IdeaEntry, IdeaStatus } from '../types/workplace';

const STATUS_META: Record<
  IdeaStatus,
  { label: string; tone: 'gray' | 'gold' | 'blue' | 'green' | 'red' }
> = {
  submitted: { label: 'Submitted', tone: 'gray' },
  under_validation: { label: 'Under Validation', tone: 'gold' },
  approved_for_implementation: { label: 'Approved for Implementation', tone: 'blue' },
  implemented: { label: 'Implemented', tone: 'green' },
  rejected: { label: 'Declined', tone: 'red' },
};

export const IdeationPage: React.FC = () => {
  const { currentUser, businessUnits, ideas, submitIdea, updateIdeaStatus, upvoteIdea } =
    useWorkplace();

  const [showNew, setShowNew] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Process Improvement');
  const [scope, setScope] = useState<'sbu' | 'group'>('sbu');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'group' | 'sbu'>('all');
  const [validatingId, setValidatingId] = useState<string | null>(null);
  const [validatorNotes, setValidatorNotes] = useState('');

  const isValidator = canValidateIdeas(currentUser);
  const canSeeAll = isGroupStrategicLead(currentUser);

  const visibleIdeas = ideas.filter((idea) => {
    const allowed =
      idea.scope === 'group' ||
      idea.businessUnitId === currentUser.businessUnitId ||
      canSeeAll;
    if (!allowed) return false;
    if (scopeFilter === 'all') return true;
    return idea.scope === scopeFilter;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    await submitIdea({
      title: title.trim(),
      description: description.trim(),
      category,
      scope,
    });
    setTitle('');
    setDescription('');
    setShowNew(false);
  };

  const handleValidation = async (idea: IdeaEntry, nextStatus: IdeaStatus) => {
    await updateIdeaStatus(idea.id, nextStatus, validatorNotes.trim());
    setValidatingId(null);
    setValidatorNotes('');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Lightbulb className="h-6 w-6 text-[#FBBD00]" />
            <h1 className="text-2xl font-bold text-[#2B2B2B]">Ideation & Innovation Hub</h1>
          </div>
          <p className="mt-1 text-sm text-[#4D4D4D]">
            Submit SBU-scoped or Group-wide ideas. SBU ideas are visible only to your SBU;
            Group-wide ideas are visible to all employees and go through validation & approval.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNew((s) => !s)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#F15A24] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#D94A17]"
        >
          <Plus className="h-4 w-4" />
          Submit Idea
        </button>
      </div>

      {showNew && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-[#F15A24]/30 bg-white p-5 shadow-sm"
        >
          <h2 className="text-sm font-bold text-[#2B2B2B]">Post a New Idea</h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Idea title..."
              required
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm md:col-span-2 focus:border-[#F15A24] focus:outline-none"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
            >
              <option>Process Improvement</option>
              <option>Operations</option>
              <option>Cost Optimisation</option>
              <option>Customer Experience</option>
              <option>Technology & Digital</option>
            </select>
          </div>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the problem, proposed solution, and expected business impact..."
            rows={3}
            required
            className="w-full rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm focus:border-[#F15A24] focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4 text-xs">
              <span className="font-semibold text-[#4D4D4D]">Visibility Scope:</span>
              <label className="flex items-center gap-1.5">
                <input
                  type="radio"
                  name="idea-scope"
                  checked={scope === 'sbu'}
                  onChange={() => setScope('sbu')}
                />
                My SBU Only
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="radio"
                  name="idea-scope"
                  checked={scope === 'group'}
                  onChange={() => setScope('group')}
                />
                Group-Wide (All Employees)
              </label>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowNew(false)}
                className="rounded-lg border border-[#E6E6E6] px-3 py-1.5 text-xs font-semibold text-[#4D4D4D]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#F15A24] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#D94A17]"
              >
                Submit for Validation
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter Tabs */}
      <div className="flex gap-1.5 self-start rounded-lg border border-[#E6E6E6] bg-white p-1 sm:w-fit">
        {(['all', 'sbu', 'group'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setScopeFilter(tab)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold uppercase transition ${
              scopeFilter === tab
                ? 'bg-[#F15A24] text-white'
                : 'text-[#4D4D4D] hover:bg-gray-100'
            }`}
          >
            {tab === 'all' ? 'All Visible' : tab === 'sbu' ? 'SBU Scoped' : 'Group-Wide'}
          </button>
        ))}
      </div>

      {/* Ideas Feed */}
      <div className="space-y-4">
        {visibleIdeas.map((idea) => {
          const sbuName =
            businessUnits.find((b) => b.id === idea.businessUnitId)?.name ?? idea.businessUnitId;
          const meta = STATUS_META[idea.status];

          return (
            <div key={idea.id} className="rounded-xl border border-[#E6E6E6] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge label={meta.label} tone={meta.tone} />
                  <StatusBadge
                    label={idea.scope === 'group' ? 'Group-Wide' : `SBU: ${sbuName}`}
                    tone={idea.scope === 'group' ? 'orange' : 'gray'}
                  />
                  <span className="text-xs text-[#4D4D4D]">{idea.category}</span>
                </div>
                <span className="text-xs text-[#4D4D4D]">{idea.createdAt}</span>
              </div>

              <h3 className="mt-2.5 text-base font-bold text-[#2B2B2B]">{idea.title}</h3>
              <p className="mt-1 text-sm text-[#4D4D4D]">{idea.description}</p>

              {idea.validatorNotes && (
                <p className="mt-3 rounded-lg bg-[#F7F8FA] px-3 py-2 text-xs text-[#4D4D4D]">
                  <strong>Validation Note:</strong> {idea.validatorNotes}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E6E6E6] pt-3">
                <span className="text-xs text-[#4D4D4D]">Proposed by {idea.authorName}</span>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => upvoteIdea(idea.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E6E6] px-3 py-1.5 text-xs font-semibold text-[#2B2B2B] transition hover:border-[#F15A24] hover:text-[#F15A24]"
                  >
                    <ThumbsUp className="h-3.5 w-3.5 text-[#F15A24]" />
                    Support ({idea.upvotes})
                  </button>

                  {isValidator && (
                    <button
                      type="button"
                      onClick={() => {
                        setValidatingId(validatingId === idea.id ? null : idea.id);
                        setValidatorNotes(idea.validatorNotes ?? '');
                      }}
                      className="rounded-lg bg-[#262628] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4D4D4D]"
                    >
                      Validate / Approve
                    </button>
                  )}
                </div>
              </div>

              {validatingId === idea.id && isValidator && (
                <div className="mt-3 space-y-2.5 rounded-lg border border-[#E6E6E6] bg-[#F7F8FA] p-3">
                  <input
                    type="text"
                    value={validatorNotes}
                    onChange={(e) => setValidatorNotes(e.target.value)}
                    placeholder="Validation / implementation notes..."
                    className="w-full rounded-lg border border-[#E6E6E6] bg-white px-3 py-1.5 text-xs focus:border-[#F15A24] focus:outline-none"
                  />
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => handleValidation(idea, 'under_validation')}
                      className="rounded-md border border-[#E6E6E6] bg-white px-2.5 py-1 text-xs font-semibold text-[#9A6700]"
                    >
                      Mark Under Validation
                    </button>
                    <button
                      type="button"
                      onClick={() => handleValidation(idea, 'rejected')}
                      className="inline-flex items-center gap-1 rounded-md bg-red-600 px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Decline
                    </button>
                    <button
                      type="button"
                      onClick={() => handleValidation(idea, 'approved_for_implementation')}
                      className="inline-flex items-center gap-1 rounded-md bg-[#F15A24] px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve for Implementation
                    </button>
                    <button
                      type="button"
                      onClick={() => handleValidation(idea, 'implemented')}
                      className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      Mark Implemented
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { BarChart3, Edit3, Lock, Plus, ShieldCheck, X } from 'lucide-react';
import { useWorkplace } from '../context/WorkplaceContext';
import { STRATEGY_UNIT_OFFICERS } from '../data/mockWorkplaceData';
import { isGroupStrategicLead } from '../lib/rbac';
import { StatusBadge } from '../components/StatusBadge';
import type { BusinessUnitId, StrategyTrackerItem } from '../types/workplace';

function diffDays(start?: string, end?: string): number | null {
  if (!start || !end) return null;
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (Number.isNaN(s) || Number.isNaN(e)) return null;
  return Math.max(0, Math.ceil((e - s) / (1000 * 60 * 60 * 24)));
}

function computeTrackerMetrics(item: StrategyTrackerItem) {
  const lengthDays = diffDays(item.plannedStartDate, item.plannedEndDate);
  const priority =
    lengthDays === null
      ? '—'
      : lengthDays <= 60
        ? 'P1'
        : lengthDays < 120
          ? 'P2'
          : 'P3';

  const startTracker =
    item.actualStartDate && item.plannedStartDate
      ? item.actualStartDate > item.plannedStartDate
        ? 'Late start'
        : 'On track'
      : 'On track';

  const endTracker =
    item.actualEndDate && item.plannedEndDate
      ? item.actualEndDate > item.plannedEndDate
        ? 'Late end'
        : 'On track'
      : 'On track';

  const actualDuration = diffDays(item.actualStartDate, item.actualEndDate);
  const durationTracker =
    actualDuration !== null && lengthDays !== null && actualDuration > lengthDays
      ? 'Too long'
      : 'Okay';

  return { lengthDays, priority, startTracker, endTracker, durationTracker };
}

export const ProjectTrackerPage: React.FC = () => {
  const { currentUser, businessUnits, trackerItems, addTrackerItem, updateTrackerDates } =
    useWorkplace();

  const strategicLead = isGroupStrategicLead(currentUser);
  const [selectedUnit, setSelectedUnit] = useState<string>(
    strategicLead ? 'all' : currentUser.businessUnitId
  );
  const [showAdd, setShowAdd] = useState(false);

  // Add form state
  const [formUnitId, setFormUnitId] = useState<BusinessUnitId>(currentUser.businessUnitId);
  const [initiativeNo, setInitiativeNo] = useState('1');
  const [initiativeTitle, setInitiativeTitle] = useState('');
  const [subInitiativeNo, setSubInitiativeNo] = useState('1.1');
  const [subInitiativeTitle, setSubInitiativeTitle] = useState('');
  const [activityNo, setActivityNo] = useState('1.1.1');
  const [activityTitle, setActivityTitle] = useState('');
  const [responsibleUnit, setResponsibleUnit] = useState('');
  const [responsibleName, setResponsibleName] = useState('');
  const [plannedStartDate, setPlannedStartDate] = useState('2026-02-01');
  const [plannedEndDate, setPlannedEndDate] = useState('2026-02-28');
  const [notes, setNotes] = useState('');

  // Edit actual dates modal
  const [editingItem, setEditingItem] = useState<StrategyTrackerItem | null>(null);
  const [actualStart, setActualStart] = useState('');
  const [actualEnd, setActualEnd] = useState('');
  const [staffRemarks, setStaffRemarks] = useState('');
  const [supervisorRemarks, setSupervisorRemarks] = useState('');

  const visibleItems = trackerItems.filter((item) => {
    if (!strategicLead) {
      return item.businessUnitId === currentUser.businessUnitId;
    }
    return selectedUnit === 'all' || item.businessUnitId === selectedUnit;
  });

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetSbu = strategicLead ? formUnitId : currentUser.businessUnitId;
    const unitLabel =
      businessUnits.find((b) => b.id === targetSbu)?.name ?? 'OCI Group';

    await addTrackerItem({
      businessUnitId: targetSbu,
      unitLabel,
      initiativeNo: initiativeNo.trim() || '1',
      initiativeTitle: initiativeTitle.trim(),
      subInitiativeNo: subInitiativeNo.trim() || undefined,
      subInitiativeTitle: subInitiativeTitle.trim() || undefined,
      activityNo: activityNo.trim() || undefined,
      activityTitle: activityTitle.trim() || undefined,
      responsibleUnit: responsibleUnit.trim() || undefined,
      responsiblePosition: 'Responsible Officer',
      responsibleName: responsibleName.trim() || undefined,
      plannedStartDate,
      plannedEndDate,
      notes: notes.trim() || undefined,
    });
    setInitiativeTitle('');
    setSubInitiativeTitle('');
    setActivityTitle('');
    setNotes('');
    setShowAdd(false);
  };

  const openEditModal = (item: StrategyTrackerItem) => {
    setEditingItem(item);
    setActualStart(item.actualStartDate ?? '');
    setActualEnd(item.actualEndDate ?? '');
    setStaffRemarks(item.staffRemarks ?? '');
    setSupervisorRemarks(item.supervisorRemarks ?? '');
  };

  const handleUpdateDates = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    await updateTrackerDates(
      editingItem.id,
      actualStart,
      actualEnd,
      staffRemarks,
      supervisorRemarks
    );
    setEditingItem(null);
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-[#F15A24]" />
            <h1 className="text-2xl font-bold text-[#2B2B2B]">
              2026 Strategy Implementation Project Tracker
            </h1>
          </div>
          <p className="mt-1 text-sm text-[#4D4D4D]">
            {strategicLead
              ? 'Group Strategic Lead view: full visibility across all SBU & Support Unit trackers.'
              : 'SBU-scoped view: showing initiatives and activities assigned to your Business Unit.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              strategicLead
                ? 'border-[#F15A24]/30 bg-[#FEF0EB] text-[#D94A17]'
                : 'border-[#E6E6E6] bg-white text-[#4D4D4D]'
            }`}
          >
            {strategicLead ? (
              <>
                <ShieldCheck className="h-3.5 w-3.5" /> Group Strategic Lead Access
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5" /> SBU-Isolated Tracker
              </>
            )}
          </span>
          <button
            type="button"
            onClick={() => setShowAdd((s) => !s)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#F15A24] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#D94A17]"
          >
            <Plus className="h-4 w-4" />
            Add Activity
          </button>
        </div>
      </div>

      {/* Responsible Officers Reference (Excel INTRO Tab) */}
      <div className="rounded-xl border border-[#E6E6E6] bg-white p-4">
        <p className="mb-2.5 text-xs font-bold tracking-wide text-[#4D4D4D] uppercase">
          2026 Strategy Responsible Officers (Excel Template Reference)
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {STRATEGY_UNIT_OFFICERS.filter(
            (o) => strategicLead || o.businessUnitId === currentUser.businessUnitId
          ).map((officer) => (
            <div
              key={officer.unitLabel}
              className="rounded-lg border border-[#E6E6E6] bg-[#F7F8FA] px-3 py-2 text-xs"
            >
              <p className="font-bold text-[#2B2B2B]">{officer.unitLabel}</p>
              <p className="text-[#4D4D4D]">Officer: {officer.officerName}</p>
            </div>
          ))}
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAddSubmit}
          className="space-y-4 rounded-xl border border-[#F15A24]/30 bg-white p-5 shadow-sm"
        >
          <h2 className="text-sm font-bold text-[#2B2B2B]">
            Add Strategy Initiative / Activity Row
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            {strategicLead && (
              <select
                value={formUnitId}
                onChange={(e) => setFormUnitId(e.target.value as BusinessUnitId)}
                className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
              >
                {businessUnits.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              value={initiativeNo}
              onChange={(e) => setInitiativeNo(e.target.value)}
              placeholder="Initiative No (e.g. 1)"
              required
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={initiativeTitle}
              onChange={(e) => setInitiativeTitle(e.target.value)}
              placeholder="Initiative Title"
              required
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm md:col-span-2"
            />
            <input
              type="text"
              value={subInitiativeNo}
              onChange={(e) => setSubInitiativeNo(e.target.value)}
              placeholder="Sub-initiative No (e.g. 1.1)"
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={subInitiativeTitle}
              onChange={(e) => setSubInitiativeTitle(e.target.value)}
              placeholder="Sub-initiative Title"
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={activityNo}
              onChange={(e) => setActivityNo(e.target.value)}
              placeholder="Activity No (e.g. 1.1.1)"
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={activityTitle}
              onChange={(e) => setActivityTitle(e.target.value)}
              placeholder="Activity Title"
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={responsibleUnit}
              onChange={(e) => setResponsibleUnit(e.target.value)}
              placeholder="Responsible Unit"
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={responsibleName}
              onChange={(e) => setResponsibleName(e.target.value)}
              placeholder="Responsible Name"
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
            />
            <div>
              <label className="mb-0.5 block text-[11px] text-[#4D4D4D]">Planned Start</label>
              <input
                type="date"
                value={plannedStartDate}
                onChange={(e) => setPlannedStartDate(e.target.value)}
                required
                className="w-full rounded-lg border border-[#E6E6E6] px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-0.5 block text-[11px] text-[#4D4D4D]">Planned End</label>
              <input
                type="date"
                value={plannedEndDate}
                onChange={(e) => setPlannedEndDate(e.target.value)}
                required
                className="w-full rounded-lg border border-[#E6E6E6] px-3 py-1.5 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-lg border border-[#E6E6E6] px-3 py-1.5 text-xs font-semibold text-[#4D4D4D]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#F15A24] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#D94A17]"
            >
              Save Row
            </button>
          </div>
        </form>
      )}

      {/* Strategic Lead SBU Filter */}
      {strategicLead && (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedUnit('all')}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              selectedUnit === 'all'
                ? 'border-[#F15A24] bg-[#F15A24] text-white'
                : 'border-[#E6E6E6] bg-white text-[#4D4D4D]'
            }`}
          >
            All SBU Trackers
          </button>
          {businessUnits.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setSelectedUnit(b.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                selectedUnit === b.id
                  ? 'border-[#F15A24] bg-[#F15A24] text-white'
                  : 'border-[#E6E6E6] bg-white text-[#4D4D4D]'
              }`}
            >
              {b.code}
            </button>
          ))}
        </div>
      )}

      {/* Strategy Tracker Table */}
      <div className="overflow-hidden rounded-xl border border-[#E6E6E6] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#262628] text-[11px] font-semibold text-[#E6E6E6] uppercase">
              <tr>
                <th className="px-3 py-3">SBU / Unit</th>
                <th className="px-3 py-3">Initiative & Hierarchy</th>
                <th className="px-3 py-3">Responsible</th>
                <th className="px-3 py-3">Planned Dates</th>
                <th className="px-3 py-3">Actual Dates</th>
                <th className="px-3 py-3">Days / Priority</th>
                <th className="px-3 py-3">Compliance Trackers</th>
                <th className="px-3 py-3 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E6E6]">
              {visibleItems.map((item) => {
                const m = computeTrackerMetrics(item);
                return (
                  <tr key={item.id} className="hover:bg-[#F7F8FA]/70">
                    <td className="px-3 py-3 font-semibold text-[#2B2B2B]">
                      {item.unitLabel}
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-bold text-[#2B2B2B]">
                        {item.initiativeNo}. {item.initiativeTitle}
                      </p>
                      {item.subInitiativeTitle && (
                        <p className="text-[#4D4D4D]">
                          {item.subInitiativeNo} {item.subInitiativeTitle}
                        </p>
                      )}
                      {item.activityTitle && (
                        <p className="text-[11px] text-[#4D4D4D]/80">
                          {item.activityNo} {item.activityTitle}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-3 text-[#4D4D4D]">
                      <p className="font-semibold text-[#2B2B2B]">
                        {item.responsibleName || 'Unassigned'}
                      </p>
                      <p className="text-[11px]">{item.responsibleUnit || '—'}</p>
                    </td>
                    <td className="px-3 py-3 font-mono text-[11px] text-[#4D4D4D]">
                      <div>Start: {item.plannedStartDate || '—'}</div>
                      <div>End: {item.plannedEndDate || '—'}</div>
                    </td>
                    <td className="px-3 py-3 font-mono text-[11px] text-[#4D4D4D]">
                      <div>Start: {item.actualStartDate || 'Pending'}</div>
                      <div>End: {item.actualEndDate || 'Pending'}</div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-[#2B2B2B]">
                          {m.lengthDays ?? '—'}d
                        </span>
                        <StatusBadge
                          label={m.priority}
                          tone={
                            m.priority === 'P1'
                              ? 'orange'
                              : m.priority === 'P2'
                                ? 'gold'
                                : 'blue'
                          }
                        />
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1">
                        <StatusBadge
                          label={m.startTracker}
                          tone={m.startTracker === 'Late start' ? 'red' : 'green'}
                        />
                        <StatusBadge
                          label={m.endTracker}
                          tone={m.endTracker === 'Late end' ? 'red' : 'green'}
                        />
                        <StatusBadge
                          label={m.durationTracker}
                          tone={m.durationTracker === 'Too long' ? 'red' : 'gray'}
                        />
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E6E6E6] px-2.5 py-1.5 text-xs font-semibold text-[#2B2B2B] hover:border-[#F15A24] hover:text-[#F15A24]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Log Dates
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Log Actual Dates & Remarks Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleUpdateDates}
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[#E6E6E6] pb-3">
              <div>
                <h2 className="text-base font-bold text-[#2B2B2B]">
                  Update Activity Compliance
                </h2>
                <p className="text-xs text-[#4D4D4D]">
                  {editingItem.initiativeTitle} — {editingItem.activityTitle || editingItem.subInitiativeTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="rounded p-1 text-[#4D4D4D] hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#4D4D4D]">
                  Actual Start Date
                </label>
                <input
                  type="date"
                  value={actualStart}
                  onChange={(e) => setActualStart(e.target.value)}
                  className="w-full rounded-lg border border-[#E6E6E6] px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#4D4D4D]">
                  Actual End Date
                </label>
                <input
                  type="date"
                  value={actualEnd}
                  onChange={(e) => setActualEnd(e.target.value)}
                  className="w-full rounded-lg border border-[#E6E6E6] px-3 py-1.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4D4D4D]">
                Staff Remarks
              </label>
              <input
                type="text"
                value={staffRemarks}
                onChange={(e) => setStaffRemarks(e.target.value)}
                className="w-full rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4D4D4D]">
                Supervisor Remarks
              </label>
              <input
                type="text"
                value={supervisorRemarks}
                onChange={(e) => setSupervisorRemarks(e.target.value)}
                className="w-full rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="rounded-lg border border-[#E6E6E6] px-3 py-1.5 text-xs font-semibold text-[#4D4D4D]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#F15A24] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#D94A17]"
              >
                Save Compliance Update
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

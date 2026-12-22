// Batch / timetable helpers: seat counts, status and clash detection.
import { formatTime, timeToMinutes } from './date';

export const BATCH_STATUS = {
  OPEN: 'Open',
  ALMOST_FULL: 'Almost Full',
  FULL: 'Full',
  CLOSED: 'Closed',
};

export function seatsFilled(batch, students) {
  return students.filter((s) => s.status === 'Active' && (s.batchIds || []).includes(batch.id)).length;
}

export function batchStats(batch, students) {
  const filled = seatsFilled(batch, students);
  const capacity = Number(batch.capacity) || 0;
  const available = Math.max(0, capacity - filled);
  const ratio = capacity ? filled / capacity : 0;
  let status = BATCH_STATUS.OPEN;
  if (filled >= capacity) status = BATCH_STATUS.FULL;
  else if (ratio >= 0.8) status = BATCH_STATUS.ALMOST_FULL;
  if (batch.closed) status = BATCH_STATUS.CLOSED;
  return { filled, capacity, available, ratio, status };
}

/** Two batches clash when they share at least one day and their times overlap. */
export function batchesOverlap(a, b) {
  if (!a || !b || a.id === b.id) return false;
  const sharedDay = (a.days || []).some((d) => (b.days || []).includes(d));
  if (!sharedDay) return false;
  return timeToMinutes(a.startTime) < timeToMinutes(b.endTime) && timeToMinutes(b.startTime) < timeToMinutes(a.endTime);
}

/** Returns the first batch the same instructor already teaches at an overlapping time. */
export function findInstructorClash(batch, batches) {
  if (!batch.instructorId) return null;
  return batches.find((b) => b.id !== batch.id && b.instructorId === batch.instructorId && batchesOverlap(batch, b)) || null;
}

/** Returns pairs of selected batches whose timings overlap for one student. */
export function findStudentClashes(batchIds, batches) {
  const selected = batchIds.map((id) => batches.find((b) => b.id === id)).filter(Boolean);
  const clashes = [];
  for (let i = 0; i < selected.length; i += 1) {
    for (let j = i + 1; j < selected.length; j += 1) {
      if (batchesOverlap(selected[i], selected[j])) clashes.push([selected[i], selected[j]]);
    }
  }
  return clashes;
}

export function batchTimeLabel(batch) {
  return `${formatTime(batch.startTime)} – ${formatTime(batch.endTime)}`;
}

export function batchDurationMinutes(batch) {
  return timeToMinutes(batch.endTime) - timeToMinutes(batch.startTime);
}

// A calm, consistent palette per subject (used by the timetable)
const SUBJECT_COLORS = [
  { bg: 'bg-blue-50', border: 'border-blue-300', text: 'text-blue-800', dot: 'bg-blue-500' },
  { bg: 'bg-sky-50', border: 'border-sky-300', text: 'text-sky-800', dot: 'bg-sky-500' },
  { bg: 'bg-emerald-50', border: 'border-emerald-300', text: 'text-emerald-800', dot: 'bg-emerald-500' },
  { bg: 'bg-violet-50', border: 'border-violet-300', text: 'text-violet-800', dot: 'bg-violet-500' },
  { bg: 'bg-amber-50', border: 'border-amber-300', text: 'text-amber-800', dot: 'bg-amber-500' },
  { bg: 'bg-rose-50', border: 'border-rose-300', text: 'text-rose-800', dot: 'bg-rose-500' },
  { bg: 'bg-teal-50', border: 'border-teal-300', text: 'text-teal-800', dot: 'bg-teal-500' },
  { bg: 'bg-indigo-50', border: 'border-indigo-300', text: 'text-indigo-800', dot: 'bg-indigo-500' },
];

export function subjectColor(subject, subjects = []) {
  const idx = Math.max(0, subjects.indexOf(subject));
  return SUBJECT_COLORS[idx % SUBJECT_COLORS.length];
}

export const STATUS_COLORS = {
  [BATCH_STATUS.OPEN]: { bg: 'bg-emerald-50', border: 'border-emerald-300', text: 'text-emerald-800', dot: 'bg-emerald-500' },
  [BATCH_STATUS.ALMOST_FULL]: { bg: 'bg-amber-50', border: 'border-amber-300', text: 'text-amber-800', dot: 'bg-amber-500' },
  [BATCH_STATUS.FULL]: { bg: 'bg-rose-50', border: 'border-rose-300', text: 'text-rose-800', dot: 'bg-rose-500' },
  [BATCH_STATUS.CLOSED]: { bg: 'bg-slate-100', border: 'border-slate-300', text: 'text-slate-700', dot: 'bg-slate-400' },
};

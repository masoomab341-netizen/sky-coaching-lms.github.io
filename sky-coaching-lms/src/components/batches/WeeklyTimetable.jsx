import { useMemo } from 'react';
import { Clock, MapPin, User } from 'lucide-react';
import { formatTime, timeToMinutes, todayDayCode, WEEK_DAYS, WEEK_DAYS_FULL } from '../../utils/date';
import { cn } from '../../utils/format';
import { STATUS_COLORS, subjectColor } from '../../utils/schedule';
import EmptyState from '../ui/EmptyState';

const PX_PER_MIN = 1.15;

/** Assign side-by-side lanes to batches that overlap on the same day. */
function layoutDay(items) {
  const sorted = [...items].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  const lanes = [];
  const placed = sorted.map((b) => {
    const start = timeToMinutes(b.startTime);
    let lane = lanes.findIndex((end) => end <= start);
    if (lane === -1) {
      lane = lanes.length;
      lanes.push(0);
    }
    lanes[lane] = timeToMinutes(b.endTime);
    return { batch: b, lane };
  });
  return { placed, laneCount: Math.max(1, lanes.length) };
}

export default function WeeklyTimetable({ batches, instructors, batchInfo, subjects, colorBy = 'subject', onSelect }) {
  const today = todayDayCode();
  const { startMin, endMin } = useMemo(() => {
    if (!batches.length) return { startMin: 14 * 60, endMin: 20 * 60 };
    const s = Math.min(...batches.map((b) => timeToMinutes(b.startTime)));
    const e = Math.max(...batches.map((b) => timeToMinutes(b.endTime)));
    return { startMin: Math.floor(s / 60) * 60, endMin: Math.ceil(e / 60) * 60 };
  }, [batches]);

  if (!batches.length) return <EmptyState title="No batches to show" message="Create a batch or change the filters to see the weekly timetable." />;

  const hours = [];
  for (let m = startMin; m <= endMin; m += 60) hours.push(m);
  const height = (endMin - startMin) * PX_PER_MIN;
  const insName = (id) => instructors.find((i) => i.id === id)?.name || 'Unassigned';

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[980px]">
        {/* Header */}
        <div className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] border-b border-slate-200">
          <div />
          {WEEK_DAYS.map((d) => (
            <div key={d} className={cn('px-2 py-3 text-center', d === today && 'bg-brand-50/70')}>
              <p className={cn('text-xs font-semibold uppercase tracking-wider', d === today ? 'text-brand-800' : 'text-slate-500')}>{d}</p>
              <p className="text-[11px] text-slate-400">{d === today ? 'Today' : WEEK_DAYS_FULL[d]}</p>
            </div>
          ))}
        </div>
        {/* Body */}
        <div className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))]">
          <div className="relative" style={{ height }}>
            {hours.map((m) => (
              <span key={m} className="absolute right-2 -translate-y-1/2 text-[11px] font-medium text-slate-400" style={{ top: (m - startMin) * PX_PER_MIN }}>
                {formatTime(`${String(Math.floor(m / 60)).padStart(2, '0')}:00`).replace(':00', '')}
              </span>
            ))}
          </div>
          {WEEK_DAYS.map((d) => {
            const { placed, laneCount } = layoutDay(batches.filter((b) => b.days.includes(d)));
            return (
              <div key={d} className={cn('relative border-l border-slate-100', d === today && 'bg-brand-50/30')} style={{ height }}>
                {hours.map((m) => (
                  <div key={m} className="absolute inset-x-0 border-t border-dashed border-slate-100" style={{ top: (m - startMin) * PX_PER_MIN }} />
                ))}
                {placed.map(({ batch: b, lane }) => {
                  const info = batchInfo[b.id];
                  const c = colorBy === 'status' ? STATUS_COLORS[info?.status] : subjectColor(b.subject, subjects);
                  const top = (timeToMinutes(b.startTime) - startMin) * PX_PER_MIN;
                  const h = (timeToMinutes(b.endTime) - timeToMinutes(b.startTime)) * PX_PER_MIN;
                  const width = 100 / laneCount;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => onSelect?.(b)}
                      title={`${b.code} · ${b.subject} (${b.className})\n${formatTime(b.startTime)} – ${formatTime(b.endTime)}\n${insName(b.instructorId)} · ${b.room || ''}`}
                      className={cn('absolute overflow-hidden rounded-lg border-l-[3px] px-2 py-1.5 text-left shadow-xs transition hover:z-10 hover:shadow-md', c.bg, c.border, c.text)}
                      style={{ top: top + 2, height: h - 4, left: `calc(${lane * width}% + 3px)`, width: `calc(${width}% - 6px)` }}
                    >
                      <p className="truncate text-[12px] font-semibold leading-tight">{b.code}</p>
                      <p className="truncate text-[11px] leading-tight opacity-90">
                        {b.subject} · {b.className}
                      </p>
                      {h > 58 && (
                        <>
                          <p className="mt-1 flex items-center gap-1 truncate text-[10.5px] opacity-80">
                            <Clock className="h-3 w-3 shrink-0" />
                            {formatTime(b.startTime)} – {formatTime(b.endTime)}
                          </p>
                          <p className="flex items-center gap-1 truncate text-[10.5px] opacity-80">
                            <User className="h-3 w-3 shrink-0" />
                            {insName(b.instructorId)}
                          </p>
                        </>
                      )}
                      {h > 90 && (
                        <p className="flex items-center gap-1 truncate text-[10.5px] opacity-80">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {b.room || '—'} · {info?.filled}/{info?.capacity}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

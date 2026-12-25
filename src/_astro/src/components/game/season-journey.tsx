import type { CalendarView } from '@/api/types.ts';

// @lat: [[web-client#Web client#Components#Season journey]]
const SEASONS = ['spring', 'summer', 'fall', 'winter'] as const;
const PHASE_LABEL: Record<string, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
  night: 'Night',
};

/** Four-season progress ribbon with the current position and phase. */
export function SeasonJourney({ calendar }: { calendar: CalendarView }) {
  const seasonIndex = SEASONS.indexOf(calendar.season);
  return (
    <ol
      className="flex flex-wrap items-center gap-1.5 text-xs"
      aria-label={`Season journey: ${calendar.season}, month ${calendar.month}, day ${calendar.dayOfMonth}, ${calendar.phase}`}
    >
      {SEASONS.map((season, index) => (
        <li
          key={season}
          aria-current={season === calendar.season ? 'step' : undefined}
          className={`rounded-full px-2 py-0.5 capitalize ${
            season === calendar.season
              ? 'bg-primary text-primary-foreground'
              : index < seasonIndex
                ? 'bg-muted text-muted-foreground'
                : 'border text-muted-foreground'
          }`}
        >
          {season}
        </li>
      ))}
      <li className="ml-auto tabular-nums text-muted-foreground">
        Y{calendar.yearIndex + 1} · month {calendar.month} · day{' '}
        {calendar.dayOfMonth} · {PHASE_LABEL[calendar.phase] ?? calendar.phase}
        {calendar.runDay === undefined ? '' : ` · run day ${calendar.runDay}`}
      </li>
    </ol>
  );
}

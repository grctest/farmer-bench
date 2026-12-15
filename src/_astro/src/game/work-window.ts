/**
 * Recurring work windows on the crop-year calendar: planting, harvest, cut,
 * thin, prune, shatter and clamp. A window such as prune 350-70 crosses the
 * year boundary, so day arithmetic is done modulo the year instead of
 * comparing two raw day numbers.
 */

// @lat: [[operator-dashboard#Web client#Game logic#Work window]]
export const DEFAULT_YEAR_DAYS = 365;

export interface WorkWindowSpec {
  readonly id: string;
  readonly kind: string;
  readonly label: string;
  readonly startDay: number;
  readonly endDay: number;
}

export interface WorkWindowBand {
  /** Percent of the year strip where the band starts (0-100). */
  readonly startPct: number;
  /** Percent of the year strip where the band ends (0-100). */
  readonly endPct: number;
}

export interface WorkWindowState {
  readonly spec: WorkWindowSpec;
  /** True when the window crosses the year boundary (start > end). */
  readonly wraps: boolean;
  readonly open: boolean;
  /** Days until the window closes when open, or until it opens when closed. */
  readonly daysLeft: number;
  /** Days since the last close; 0 while open or before the first open. */
  readonly daysLate: number;
  /** Crop-year day the window next opens. */
  readonly nextOpenDay: number;
  /** Crop-year day the window next closes. */
  readonly nextCloseDay: number;
  /** Band segments on the year strip; two segments when the window wraps. */
  readonly bands: readonly WorkWindowBand[];
  /** Percent position of today on the year strip. */
  readonly todayPct: number;
}

function mod(day: number, yearDays: number): number {
  return ((day % yearDays) + yearDays) % yearDays;
}

function pct(day: number, yearDays: number): number {
  return Math.max(0, Math.min(100, (day / yearDays) * 100));
}

/**
 * Position of one window relative to the current day. Pure arithmetic: no
 * engine value is guessed, and a wrap window is treated as one window that
 * opens late in the year and closes early in the next.
 */
export function workWindowState(
  spec: WorkWindowSpec,
  currentDay: number,
  yearDays: number = DEFAULT_YEAR_DAYS,
): WorkWindowState {
  const year = Math.max(1, Math.round(yearDays));
  const start = mod(spec.startDay, year);
  const end = mod(spec.endDay, year);
  const today = mod(currentDay, year);
  const wraps = start > end;
  const singleDay = start === end;
  const open = singleDay
    ? today === start
    : wraps
      ? today >= start || today <= end
      : today >= start && today <= end;

  let daysLeft: number;
  let daysLate = 0;
  let nextOpenDay: number;
  let nextCloseDay: number;
  if (open) {
    nextOpenDay = start;
    if (singleDay) {
      daysLeft = 0;
      nextCloseDay = end;
    } else if (wraps && today > end) {
      daysLeft = year - today + end;
      nextCloseDay = end + year;
    } else {
      daysLeft = end - today;
      nextCloseDay = end;
    }
  } else {
    nextOpenDay = today < start ? start : start + year;
    daysLeft = nextOpenDay - today;
    nextCloseDay = nextOpenDay - start + end;
    if (nextCloseDay < nextOpenDay) nextCloseDay += year;
    daysLate = today > end ? today - end : 0;
  }

  const bands: WorkWindowBand[] =
    wraps && !singleDay
      ? [
          { startPct: pct(start, year), endPct: 100 },
          { startPct: 0, endPct: pct(end, year) },
        ]
      : [{ startPct: pct(start, year), endPct: pct(end, year) }];

  return {
    spec,
    wraps,
    open,
    daysLeft,
    daysLate,
    nextOpenDay,
    nextCloseDay,
    bands,
    todayPct: pct(today, year),
  };
}

/** Plain words for one window state, never a bare pair of numbers. */
export function workWindowText(state: WorkWindowState): string {
  const { spec } = state;
  const span = state.wraps
    ? `open day ${spec.startDay} through day ${spec.endDay}`
    : spec.startDay === spec.endDay
      ? `one day, day ${spec.startDay}`
      : `open day ${spec.startDay} through day ${spec.endDay}`;
  if (state.open) {
    return `${span} · closes in ${state.daysLeft} day(s)`;
  }
  const late =
    state.daysLate > 0 ? ` · closed ${state.daysLate} day(s) ago` : '';
  return `${span} · opens in ${state.daysLeft} day(s) at day ${state.nextOpenDay}${late}`;
}

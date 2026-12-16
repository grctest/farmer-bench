import type { WeatherDayView, WeatherView } from '@/api/types.ts';
import { asRecord } from '@/game/format.ts';

// @lat: [[web-client#Web client#Components#Weather strip]]
const MUTED = 'text-muted-foreground';
const EST_TITLE =
  'Seeded forecast from the run stream - an estimate, not a settled reading.';
const CHIP = 'rounded border px-1.5 py-0.5 text-[10px]';

function num(record: Record<string, unknown>, key: string): number | undefined {
  const value = record[key];
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function text(
  record: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = record[key];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

/** Cause word for a work-window code; unknown codes are shown verbatim. */
const WINDOW_CAUSE: Record<string, string> = {
  OK: 'open',
  TRAFFICABILITY: 'closed - ground too wet',
  SMOKE_RESTRICTED: 'closed - smoke',
  LIGHTNING_WINDOW: 'closed - lightning',
};

function windowLabel(window: Record<string, unknown>): string | undefined {
  const status = text(window, 'status');
  if (status === undefined) return undefined;
  const code = text(window, 'code');
  if (status === 'open') return 'open';
  return code === undefined
    ? status
    : (WINDOW_CAUSE[code] ?? `${status} - ${code}`);
}

function DayCell({ day }: { day: WeatherDayView }) {
  const band = day.band;
  return (
    <div className="rounded border px-1 py-0.5 text-center text-[10px]">
      <div className="font-medium">
        {day.offset === 0 ? 'Today' : `+${day.offset}`}
      </div>
      <div className="tabular-nums">
        {Math.round(day.tMaxC)}°/{Math.round(day.tMinC)}°
      </div>
      <div className={`tabular-nums ${MUTED}`}>{day.precipMm.toFixed(1)}mm</div>
      <div className={`tabular-nums ${MUTED}`} title="Engine 80% band">
        {band?.tMinC === undefined
          ? 'band n/p'
          : `${Math.round(band.tMinC.p10)}-${Math.round(band.tMinC.p90)}°`}
      </div>
      {day.estimate === true ? (
        <div className="uppercase tracking-wide" title={EST_TITLE}>
          <span className="border-b border-dotted">est.</span>
        </div>
      ) : (
        <div className={`uppercase tracking-wide ${MUTED}`}>settled</div>
      )}
    </div>
  );
}

/**
 * Guided Farm weather surface: today's hazards and work windows plus the
 * 7-day outlook, each row labelled with its source and uncertainty.
 * Purpose: one weather surface for every weather-driven decision card.
 * Owner: this file. Sync: every number shown comes from the weather
 * projection; nothing is re-derived from a threshold here.
 */
export function WeatherStrip({
  weather,
}: {
  weather: WeatherView | undefined;
}) {
  if (weather === undefined) return null;
  const today = asRecord(weather.today);
  const run = asRecord(today['forecastBand']);
  const heatDome = asRecord(today['heatDome']);
  const spike = asRecord(today['spikeProbabilityBand']);
  const workWindow = asRecord(today['workWindow']);
  const smokeIndex = num(today, 'smokeIndex');
  const lightning = today['lightningWindow'] === true;
  const band = text(run, 'band');
  const wetStreak = num(run, 'wetStreakDays');
  const dryStreak = num(run, 'dryStreakDays');
  const pWetTomorrow = num(run, 'pWetTomorrow');
  const regime = text(run, 'regime');

  const notPublished: string[] = [];
  if (band === undefined) notPublished.push('run state');
  if (heatDome['armed'] === undefined) notPublished.push('heat-dome arming');
  if (num(spike, 'probabilityPct') === undefined) {
    notPublished.push('heat-spike probability');
  }

  return (
    <div className="pt-1 font-sans" aria-label="Weather strip">
      <div className="flex flex-wrap gap-1 text-[10px]">
        {regime === undefined ? null : (
          <span className={CHIP} title="Climate regime in force this year">
            regime {regime}
          </span>
        )}
        {band === undefined ? null : (
          <span className={CHIP}>
            {band === 'wet'
              ? `wet run · day ${wetStreak ?? '?'}`
              : band === 'dry'
                ? `dry run · day ${dryStreak ?? '?'}`
                : 'run transition'}
            {pWetTomorrow === undefined
              ? ''
              : ` · p(wet tomorrow) ${Math.round(pWetTomorrow * 100)}%`}
          </span>
        )}
        {heatDome['armed'] === undefined ? null : (
          <span className={CHIP}>
            {heatDome['armed'] === true
              ? 'heat dome armed'
              : 'heat dome not armed'}
            {num(heatDome, 'hotDayStreak') === undefined
              ? ''
              : ` · hot streak ${num(heatDome, 'hotDayStreak')}/${
                  num(heatDome, 'requiredHotDays') ?? '?'
                }`}
            {num(heatDome, 'triggerTempC') === undefined
              ? ''
              : ` · trigger ${num(heatDome, 'triggerTempC')}°C`}
          </span>
        )}
        {num(spike, 'probabilityPct') === undefined ? null : (
          <span className={CHIP}>
            heat spike {num(spike, 'probabilityPct')}% · +
            {num(spike, 'minUpliftC') ?? '?'}-{num(spike, 'maxUpliftC') ?? '?'}
            °C
            {Array.isArray(spike['activeMonths'])
              ? ` · months ${(spike['activeMonths'] as readonly unknown[]).join(',')}`
              : ''}
          </span>
        )}
        {smokeIndex === undefined ? null : (
          <span className={CHIP}>smoke index {smokeIndex}</span>
        )}
        {lightning ? <span className={CHIP}>lightning window</span> : null}
      </div>

      <div className="mt-1 flex flex-wrap gap-1 text-[10px]">
        {(['spray', 'harvest', 'outdoor'] as const).map((key) => {
          const label = windowLabel(asRecord(workWindow[key]));
          return label === undefined ? null : (
            <span key={key} className={CHIP}>
              {key}: {label}
            </span>
          );
        })}
        {Object.keys(workWindow).length === 0 ? (
          <span className={MUTED}>Work-window verdicts not published.</span>
        ) : (
          <span className={MUTED}>
            Today only - the engine publishes no future-day verdict.
          </span>
        )}
      </div>

      <div className="mt-1 flex items-baseline justify-between text-[10px] uppercase tracking-wide text-muted-foreground">
        <span>7-day outlook</span>
        <span>estimate · seeded</span>
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {weather.days.map((day) => (
          <DayCell key={day.offset} day={day} />
        ))}
      </div>
      <p className={`mt-1 text-[10px] ${MUTED}`}>
        Bands come from the engine 3-day outlook; days without a band have
        uncertainty not published - treat them as estimates.
      </p>
      {notPublished.length === 0 ? null : (
        <p className={`text-[10px] ${MUTED}`}>
          Not published: {notPublished.join(', ')}.
        </p>
      )}
    </div>
  );
}

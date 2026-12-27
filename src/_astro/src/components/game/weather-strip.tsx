import type {
  ClimateDeskView,
  WeatherDayView,
  WeatherView,
} from '@/api/types.ts';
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

function bandRange(
  band: { p10: number; p50: number; p90: number } | undefined,
  unit: string,
  digits = 0,
): string | undefined {
  if (band === undefined) return undefined;
  return `${band.p10.toFixed(digits)}-${band.p90.toFixed(digits)}${unit}`;
}

function DayCell({ day }: { day: WeatherDayView }) {
  const band = day.band;
  // Every band the engine published is shown; a missing one is named rather
  // than silently dropped, so the row cannot read as fully certain.
  const tMinBand = bandRange(band?.tMinC, '°');
  const tMaxBand = bandRange(band?.tMaxC, '°');
  const precipBand = bandRange(band?.precipMm, 'mm', 1);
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
        {tMinBand === undefined && tMaxBand === undefined
          ? 'temp band n/p'
          : `${tMinBand ?? '?'} / ${tMaxBand ?? '?'}`}
      </div>
      <div className={`tabular-nums ${MUTED}`} title="Engine 80% precip band">
        {precipBand === undefined ? 'precip band n/p' : precipBand}
      </div>
      <div
        className={`tabular-nums ${MUTED}`}
        title="Daily mean, from the weather projection"
      >
        wind {day.windMs.toFixed(1)}m/s · {Math.round(day.relativeHumidityPct)}
        %RH · {day.solarMj.toFixed(1)}MJ
      </div>
      <div
        className={`tabular-nums ${MUTED}`}
        title="Leaf wetness from the engine weather projection"
      >
        {day.leafWetnessHours === undefined
          ? 'leaf wetness n/p'
          : `leaf wetness ${Math.round(day.leafWetnessHours * 10) / 10}h`}
      </div>
      {day.convectiveCell === undefined ? null : (
        <div
          className={`tabular-nums ${MUTED}`}
          title={`Convective cell ${day.convectiveCell.xM.toFixed(0)},${day.convectiveCell.yM.toFixed(0)}m`}
        >
          cell {Math.round(day.convectiveCell.intensity * 100)}%
        </div>
      )}
      {day.heatSpikeUpliftC === undefined ||
      day.heatSpikeUpliftC <= 0 ? null : (
        <div
          className="tabular-nums text-warning"
          title="Seeded heat-spike uplift"
        >
          heat spike +{day.heatSpikeUpliftC.toFixed(1)}°C
        </div>
      )}
      {day.basis === 'settled' ? (
        <div className={`uppercase tracking-wide ${MUTED}`}>settled</div>
      ) : (
        <div className="uppercase tracking-wide" title={EST_TITLE}>
          <span className="border-b border-dotted">
            {day.basis === 'engine-band' ? 'band' : 'est.'}
          </span>
        </div>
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
  climate,
  fields,
}: {
  weather: WeatherView | undefined;
  climate?: ClimateDeskView;
  fields?: readonly unknown[];
}) {
  if (weather === undefined && climate === undefined) return null;
  const today = asRecord(weather?.today);
  const run = asRecord(today['forecastBand']);
  const heatDome = asRecord(today['heatDome']);
  const spike = asRecord(today['spikeProbabilityBand']);
  const workWindow = asRecord(today['workWindow']);
  const stormOutlook = asRecord(today['stormOutlook']);
  const stormSteps = Array.isArray(stormOutlook['steps'])
    ? stormOutlook['steps'].map(asRecord)
    : [];
  const workWindowForecast = Array.isArray(today['workWindowForecast'])
    ? today['workWindowForecast'].map(asRecord)
    : [];
  const smokeIndex = num(today, 'smokeIndex');
  const smokeRestrictIndex = num(today, 'smokeRestrictIndex');
  const lightning = today['lightningWindow'] === true;
  const band = text(run, 'band');
  const wetStreak = num(run, 'wetStreakDays');
  const dryStreak = num(run, 'dryStreakDays');
  const pWetTomorrow = num(run, 'pWetTomorrow');
  const regime = text(run, 'regime');
  const cropStages = [
    ...new Set(
      (fields ?? [])
        .map((raw) => text(asRecord(asRecord(raw)['crop']), 'stage'))
        .filter((stage): stage is string => stage !== undefined),
    ),
  ];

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
        {climate?.regime === undefined ? null : (
          <span
            className={CHIP}
            title="Active climate regime from desks.weather.climate"
          >
            climate {climate.regime.kind} · severity {climate.regime.severity}
            {' · '}ends day {climate.regime.endsDay} (year{' '}
            {climate.regime.endsYearIndex})
          </span>
        )}
        {climate === undefined ||
        climate.enabledExtremePack.length === 0 ? null : (
          <span className={CHIP} title="Extreme pack the active regime enabled">
            extreme pack: {climate.enabledExtremePack.join(', ')}
          </span>
        )}
        {climate?.truncated === true ? (
          <span className={`${CHIP} ${MUTED}`}>extreme pack truncated</span>
        ) : null}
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
        {cropStages.length === 0 ? null : (
          <span
            className={CHIP}
            title="Current crop stages the run overlaps, from the field observations"
          >
            crop stage {cropStages.join(', ')}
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
        {num(spike, 'probabilityPct') === undefined ? (
          <span className={`${CHIP} ${MUTED}`}>heat spike not reported</span>
        ) : (
          <span className={CHIP}>
            heat spike {num(spike, 'probabilityPct')}%
            {num(spike, 'probabilityPct') === 0
              ? ''
              : ` · about 1 in ${Math.max(
                  1,
                  Math.round(100 / (num(spike, 'probabilityPct') ?? 1)),
                )}`}{' '}
            · +{num(spike, 'minUpliftC') ?? '?'}-
            {num(spike, 'maxUpliftC') ?? '?'}
            °C
            {Array.isArray(spike['activeMonths'])
              ? ` · months ${(spike['activeMonths'] as readonly unknown[]).join(',')}`
              : ''}
          </span>
        )}
        {smokeIndex === undefined ? null : (
          <span className={CHIP}>
            smoke index {smokeIndex}
            {smokeRestrictIndex === undefined
              ? ''
              : ` / ${smokeRestrictIndex} restrict`}
          </span>
        )}
        {lightning ? <span className={CHIP}>lightning window</span> : null}
        {stormSteps.length === 0 ? null : (
          <span
            className={CHIP}
            title={`Compound campaign ${text(stormOutlook, 'campaignId') ?? ''}`}
          >
            storm outlook:{' '}
            {stormSteps
              .map((step) => {
                const kind = text(step, 'kind') ?? 'hazard';
                if (step['active'] === true) return `${kind} now`;
                const days = num(step, 'daysUntilStart');
                return `${kind} ${days === undefined ? '?' : `in ${days}d`}`;
              })
              .join(' · ')}
          </span>
        )}
        {(() => {
          const cell = weather?.days?.[0]?.convectiveCell;
          if (cell === undefined) return null;
          return (
            <span
              className={CHIP}
              title="Seeded convective cell centroid and intensity"
            >
              cell ({cell.xM.toFixed(0)}, {cell.yM.toFixed(0)}) ·{' '}
              {Math.round(cell.intensity * 100)}%
            </span>
          );
        })()}
      </div>

      <div className="mt-1 flex flex-wrap gap-1 text-[10px]">
        {(['spray', 'harvest', 'outdoor'] as const).map((key) => {
          const window = asRecord(workWindow[key]);
          const label = windowLabel(window);
          if (label === undefined) return null;
          const reasons = Array.isArray(window['reasons'])
            ? window['reasons'].filter(
                (entry): entry is string => typeof entry === 'string',
              )
            : [];
          const enablingTool = text(window, 'enablingTool');
          const detail = [
            reasons.length === 0 ? undefined : reasons.join(', '),
            enablingTool === undefined ? undefined : `open with ${enablingTool}`,
          ]
            .filter((entry): entry is string => entry !== undefined)
            .join(' · ');
          return (
            <span
              key={key}
              className={CHIP}
              title={detail.length === 0 ? undefined : detail}
              aria-label={`${key} work window: ${label}${reasons.length === 0 ? '' : ` (${reasons.join(', ')})`}`}
            >
              {key}: {label}
            </span>
          );
        })}
        {(() => {
          // One overall verdict with its causes in the accessible name, so a
          // player does not have to infer the day's state from three chips.
          const rows = (['spray', 'harvest', 'outdoor'] as const).flatMap(
            (key) => {
              const window = asRecord(workWindow[key]);
              const status = text(window, 'status');
              return status === undefined
                ? []
                : [{ key, status, label: windowLabel(window) ?? status }];
            },
          );
          if (rows.length === 0) return null;
          const overall = rows.some((row) => row.status === 'closed')
            ? 'Closed'
            : rows.some((row) => row.status !== 'open')
              ? 'Restricted'
              : 'Open';
          const causes = rows
            .map((row) => `${row.key} ${row.label}`)
            .join(', ');
          return (
            <span
              className={`${CHIP} font-medium`}
              aria-label={`Work window ${overall}: ${causes}`}
              title={causes}
            >
              {overall}
            </span>
          );
        })()}
        {Object.keys(workWindow).length === 0 ? (
          <span className={MUTED}>Work-window verdicts not published.</span>
        ) : workWindowForecast.length === 0 ? (
          <span className={MUTED}>
            Today only - the engine publishes no future-day verdict.
          </span>
        ) : (
          workWindowForecast.map((row, index) => {
            const label = (['spray', 'harvest', 'outdoor'] as const)
              .map(
                (key) =>
                  `${key} ${windowLabel(asRecord(row[key])) ?? 'not published'}`,
              )
              .join(' · ');
            return (
              <span
                key={`wf-${num(row, 'dayOffset') ?? index}`}
                className={CHIP}
              >
                +{num(row, 'dayOffset') ?? '?'}d {label}
              </span>
            );
          })
        )}
      </div>

      <div className="mt-1 flex items-baseline justify-between text-[10px] uppercase tracking-wide text-muted-foreground">
        <span>7-day outlook</span>
        <span>estimate · seeded</span>
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {(weather?.days ?? []).map((day) => (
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

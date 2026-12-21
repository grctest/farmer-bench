import type { WeatherView } from '@/api/types.ts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

// @lat: [[web-client#Web client#Components#Weather Card]]
function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function num(record: Record<string, unknown>, key: string): number | undefined {
  const value = record[key];
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function WeatherGlyph({
  precipMm,
  tMinC,
}: {
  precipMm: number;
  tMinC: number;
}) {
  if (precipMm >= 1) {
    return (
      <svg viewBox="0 0 24 24" className="mx-auto h-5 w-5" aria-hidden="true">
        <path
          d="M7 15a4 4 0 1 1 .8-7.9A5 5 0 0 1 17.5 9 3.5 3.5 0 0 1 17 16H7z"
          className="fill-muted-foreground/70"
        />
        <path
          d="M8 18l-1 2M12 18l-1 2M16 18l-1 2"
          className="stroke-chart-3"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (tMinC <= 0) {
    return (
      <svg viewBox="0 0 24 24" className="mx-auto h-5 w-5" aria-hidden="true">
        <path
          d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9"
          className="stroke-chart-3"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="mx-auto h-5 w-5" aria-hidden="true">
      <circle cx="12" cy="12" r="4.5" className="fill-chart-2" />
      <path
        d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"
        className="stroke-chart-2"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function WeatherCard({ weather }: { weather: WeatherView | undefined }) {
  if (weather === undefined) return null;
  const today = asRecord(weather.today);
  const band = asRecord(today['forecastBand']);
  const workWindow = asRecord(today['workWindow']);
  const low = num(today, 'tMinC');
  const high = num(today, 'tMaxC');
  const rain = num(today, 'precipMm');
  const wind = num(today, 'windMs');
  const humidity = num(today, 'relativeHumidityPct');

  return (
    <Card>
      <CardHeader>
        <CardTitle>Weather</CardTitle>
        <CardDescription>
          Today plus a 7-day outlook derived from the run seed.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-1.5 text-xs">
          {low === undefined ? null : (
            <span className="rounded border px-2 py-0.5">low {low}°C</span>
          )}
          {high === undefined ? null : (
            <span className="rounded border px-2 py-0.5">high {high}°C</span>
          )}
          {rain === undefined ? null : (
            <span className="rounded border px-2 py-0.5">rain {rain} mm</span>
          )}
          {wind === undefined ? null : (
            <span className="rounded border px-2 py-0.5">wind {wind} m/s</span>
          )}
          {humidity === undefined ? null : (
            <span className="rounded border px-2 py-0.5">
              humidity {humidity}%
            </span>
          )}
          {typeof band['band'] === 'string' ? (
            <span className="rounded bg-secondary px-2 py-0.5 text-secondary-foreground">
              {band['band']}
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {weather.days.map((day) => (
            <div
              key={day.offset}
              className="rounded border px-1 py-1.5 text-center text-[11px]"
            >
              <div className="font-medium">
                {day.offset === 0 ? 'Today' : `+${day.offset}`}
              </div>
              <WeatherGlyph precipMm={day.precipMm} tMinC={day.tMinC} />
              <div className="tabular-nums">
                {Math.round(day.tMaxC)}°/{Math.round(day.tMinC)}°
              </div>
              <div className="text-muted-foreground tabular-nums">
                {day.precipMm.toFixed(1)}mm
              </div>
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                {day.basis === 'settled'
                  ? 'settled'
                  : day.basis === 'engine-band'
                    ? 'engine band'
                    : 'seeded outlook'}
              </div>
              {day.band?.tMinC === undefined &&
              day.band?.tMaxC === undefined &&
              day.band?.precipMm === undefined ? (
                <div className="text-[10px] text-muted-foreground">
                  uncertainty not published
                </div>
              ) : (
                <div className="text-[10px] text-muted-foreground">
                  {day.band?.tMaxC === undefined
                    ? ''
                    : `high ${Math.round(day.band.tMaxC.p10)}-${Math.round(day.band.tMaxC.p90)}° `}
                  {day.band?.tMinC === undefined
                    ? ''
                    : `low ${Math.round(day.band.tMinC.p10)}-${Math.round(day.band.tMinC.p90)}° `}
                  {day.band?.precipMm === undefined
                    ? ''
                    : `rain ${day.band.precipMm.p10.toFixed(1)}-${day.band.precipMm.p90.toFixed(1)}mm`}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
          {(['spray', 'harvest', 'outdoor'] as const).map((key) => {
            const window = asRecord(workWindow[key]);
            if (typeof window['status'] !== 'string') return null;
            return (
              <span
                key={key}
                title={
                  typeof window['code'] === 'string'
                    ? window['code']
                    : undefined
                }
                className="rounded border px-2 py-0.5"
              >
                {key}: {window['status']}
              </span>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

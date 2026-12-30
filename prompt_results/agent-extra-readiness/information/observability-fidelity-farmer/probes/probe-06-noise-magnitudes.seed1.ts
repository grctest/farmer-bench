/**
 * Probe: noisy magnitude units in applyAgentObservability vs applyObservability.
 * The same NOISY_NUMERIC_KEYS table is used with `scaled()` (a relative factor)
 * for arbitrary read-tool payloads, so healthPct (designed as ±3 points) and
 * soilTemperatureC (designed as ±1°C) become ±300% and ±100% multipliers.
 *
 * Run: bun probe-06-noise-magnitudes.seed1.ts
 */
import { applyAgentObservability } from '../../../../../src/farmbench/runner/observability.ts';

const herdPayload = { herds: [{ id: 'H-001', healthPct: 100 }] };
const fieldPayload = { fields: [{ id: 'F-001', soilTemperatureC: 20 }] };
let hMin = Infinity, hMax = -Infinity, tMin = Infinity, tMax = -Infinity;
let hExtreme = '';
for (let i = 0; i < 2_000; i += 1) {
  const seed = `noise-unit-seed-${i}`;
  const h: any = applyAgentObservability(herdPayload, { level: 'noisy', seed });
  const f: any = applyAgentObservability(fieldPayload, { level: 'noisy', seed });
  const hp = h.herds?.[0]?.healthPct;
  const tp = f.fields?.[0]?.soilTemperatureC;
  if (hp < hMin) hMin = hp;
  if (hp > hMax) { hMax = hp; hExtreme = seed; }
  if (tp < tMin) tMin = tp;
  if (tp > tMax) tMax = tp;
}
console.log(
  JSON.stringify(
    {
      healthPctInput: 100,
      healthPctRange: [hMin, hMax],
      extremeSeed: hExtreme,
      soilTempInputC: 20,
      soilTempRangeC: [tMin, tMax],
      expectedHealthBand: [97, 103],
      expectedSoilTempBandC: [19, 21],
    },
    null,
    2,
  ),
);

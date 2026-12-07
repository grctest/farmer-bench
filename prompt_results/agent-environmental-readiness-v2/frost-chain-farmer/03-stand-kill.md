# Stage 3 — Stand kill

Does a frost event kill tender stands through a real factor that mutates the
stand, not just a notice?

## What works

- `frostKillFactor` (`timing-curves.ts:248`) returns a graded survival factor
  below the crop hardiness, using a 2.2 °C slope for tender tissue and a 12 °C
  slope for hardened winter wheat.
- `frostKillGate` (`agronomy.ts:834`) adds the protected buffer and calls it;
  agronomy compares the result to 0 and, when it fails, sets
  `failedStand = true, killCause = 'frost'` (`agronomy.ts:1842-1856`) which
  rewrites the stand to `stage: 'failed'`, `dailyQuality: 0`,
  `cumulativeQuality ≤ 0.02`. That is real state mutation, not a notice.
- The kill uses field-local temperature: `frostKillMinC = min(localWeather.tMinC,
  frostFloorC)` when frost is forecast, with the pocket offset clamped to
  `[-5.5, -0.5] °C` (`agronomy-field-weather.ts:146-154`).

## What is broken or missing for an AI agent

- **The kill temperature and the gate temperature are different authorities.**
  Kill uses the field-local frost floor; the planting and harvest gates use
  regional `dailyWeather` (Stage 1/4). The agent can pass a gate and still be
  killed, or vice versa.
  The prompt's remaining [Critical] caveat about `frostHarvestGateForField`
  packaging the buffer is now **stale for the buffer itself** (the harvest tools
  pass `protectedBufferC: frostBufferC(field)`), but it points at a real issue:
  the tools call `frostHarvestGate` directly rather than the parity-pinned
  delegate `frostHarvestGateForField`, so `assertFrostHarvestGateParity` never
  runs on the live path.
- **Guarded survival is a multiplier, not a pass.** A protected stand still
  gets `frostGuardSurvivalFactor` (≤0.85) applied to `thermalQuality`
  (`agronomy.ts:1824-1841`), so protection cannot fully save a stand.
- **Kill is binary at the stand level.** There is no partial stand loss; either
  the factor is >0 and the stand continues or it is 0 and the stand fails.

## Fix

1. Route the harvest tools through `frostHarvestGateForField` so parity is
   asserted on the live path.
2. Use one frost-temperature authority across kill and gates.
3. Optionally model partial stand loss from the graded factor instead of a
   binary fail.

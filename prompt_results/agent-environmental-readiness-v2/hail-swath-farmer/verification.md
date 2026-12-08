# Verification

What was checked for the hail-swath lens, and what was not.

## Method

- Static inspection of `lat.md/weather.md`, `lat.md/spatial-realism.md`,
  `lat.md/crops.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` and the
  cited source symbols.
- Repository-wide text search (`grep`) over `src/farmbench` for the hail
  symbols to find every writer/reader pair.
- **No code was executed.** Shell execution is forbidden in this run, so no
  seed was played and no test was run. Findings are static wiring claims, not
  observed outcomes.

## What was confirmed

- `hailSwathIntensity` returns 0 outside the band (`weather.ts:1553`), but
  `agronomy.ts:1717-1722` applies a 0.3 background share when hail is active.
- `hailDamageFactor` max loss equals the stage weight (≤0.85), below the
  published `stageDependentLoss` band 0.4–1.
- `grid-tick.ts:632` passes `hailActive ? 1 : 0` as the swath probability.
- `set_field_microclimate` has no cash posting and writes `hailRiskMultiplier`
  and `locationM`.
- The band test at `weather.ts:1554` is unreachable.

## What could not be verified statically

- The realised number of hail days and the spread of per-field losses on
  `--seed 1` (needs a played season).
- Whether the grid and agronomy swaths differ numerically for the same
  field/day (would need execution of both functions).

## Recommended checks before relying on the fixes

1. On `--seed 1`, log per-field `hailFieldIntensity` on a hail day and confirm
   out-of-swath fields are exactly 0 after HS-01.
2. Call both swath functions for the same field/day and assert equality after
   HS-03.
3. Confirm `set_field_microclimate` with `hailRiskMultiplier: 0` no longer
   removes damage after HS-02.

## Enhancement pass (enh-006)

All nine findings were re-derived from current source rather than trusted.

- Re-verified: `weather.ts:1499-1573` (`fieldLocationFromId`, `hailSwathIntensity`,
  `hailDamageForField`), `spatial/weather-field.ts:129-172` (`hailSwathForDay`),
  `spatial/grid-tick.ts:628-635`, `agronomy.ts:248-250,1396-1398,1688-1726,1867-1874,1967-1968`,
  `yield.ts:431-450`, `calibrated-weather.ts:365-369`, `water-operations.ts:752-779`,
  `quotes.ts:982-1054`, `insurance-engine.ts:91-100,438-538,799-894`.
- Corrected: HS-07 (Medium -> Low) - hail is a prevented-planting qualifying event and crop-loss
  claims settle generically; the missing piece is per-field hail attribution.
- Newly checked: the background branch's multiplier bypass and edge-intensity inversion
  (NEW-01), by arithmetic over `weather.ts:1555-1559` and `agronomy.ts:1708-1722`.
- Not re-verified: no seed was played and no function was executed - runtime not re-probed
  (fixed setup would be seed 42, current ruleset, "standard diversified farm", 365 days).
  Whether the grid and agronomy swaths differ numerically for one field/day still needs
  execution.
- Queries used (grep scoped to `src/farmbench`, include `*.ts`): `HAIL_BACKGROUND_INTENSITY_SHARE|
  HAIL_KILL_THRESHOLD|HAIL_EVENT_INTENSITY`; `hailSwathIntensity|hailDamageForField|
  hailSwathForDay|hailDamageFactor`; `hail` in the insurance and events engines. Docs re-read
  this pass: `lat.md/weather.md` (Daily weather, Field weather) and
  `prompts/environmental-prompts/14-hail-swath-farmer.md`. The other prompt-named docs
  (`spatial-realism`, `crops`, `tool-domains`, `tool-catalog`) were not re-read; the source
  symbols above were checked directly instead.
- Evidence-class summary of the enhancement: all re-derivations are source-verified
  (file:line). No committed-artifact, runtime-probed or historical evidence was added.

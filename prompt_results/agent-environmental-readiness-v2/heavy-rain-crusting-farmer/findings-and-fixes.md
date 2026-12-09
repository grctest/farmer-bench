# Findings and fixes — heavy-rain crusting farmer

Severity-ranked. Each finding cites the exact file/symbol and a concrete fix.

Enhancement pass: 5 confirmed · 1 corrected · 1 invalidated · 2 new.

## High

### F-1: The persona profit lens does not model crusting
`src/farmbench/runner/lifecycle-drivers-environmental.ts:774-781` registers `heavy-rain-crusting-farmer` as a `fieldLens` over `compaction` + soil N with arms `['replanted', 'crusted']`. It never touches rain, crust loss or replant, so the scored NAV delta attributes soil fertility to the crust persona.

**Fix:** replace the entry with a crust-specific lens, e.g. a `pairedLens` over the crust path that (a) sets a post-planting `rainMmLast24h`/`stand.crustRain48hMm` heavy event on the bad arm, and (b) exercises a replant on the good arm. Do not reuse `fieldLens(FERTILE, DEPLETED)`.

**Re-verified:** `lifecycle-drivers-environmental.ts:774-781` is unchanged; the only crust-named lens is `paired-rain-crusting-farmer` at `:1834-1841`, whose rain half is inert (F-2) (source-verified).

### F-2: The paired rain-crusting lens patches a field the crust path never reads
`crustingRainFieldTransform` writes `rainMmLast48h` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:498`), but `cropWeatherStress` derives crust accumulation from `field.rainMmLast24h` or `stand.crustRain48hMm` (`src/farmbench/engine/crop-zones.ts:1573-1578`).

**Fix:** in `crustingRainFieldTransform`, patch `rainMmLast24h` (and optionally `cropStand.crustRain48hMm`) instead of `rainMmLast48h`; or make `cropWeatherStress` prefer the larger of `rainMmLast24h` and `rainMmLast48h`. Add a unit test asserting the lens arm changes `crustLossFraction`.

**Re-verified:** the transform still patches `rainMmLast48h` (`:498`) and the crust path still reads `field.rainMmLast24h` / `stand.crustRain48hMm` (`crop-zones.ts:1573-1578`) (source-verified). Additional note: `rainMmLast48h` is itself overwritten from `rainMmLast24h` on the next night tick (`weather.ts:118-121`), so the lens patch is doubly transient.

## Medium

### F-3: Rain accumulators are night-stale while crust telemetry is tick-fresh
`rainMmLast24h`/`rainMmLast48h` are written only on the night tick (`src/farmbench/engine/agronomy.ts:1508-1510` via `nextFieldRainAccumulator`, `src/farmbench/engine/weather.ts:107-121`), but `stand.crustRain48hMm` updates every agronomy tick (`src/farmbench/engine/crop-zones.ts:1573-1584`). `get_field_status` (`src/farmbench/tools/registry/observability.ts:617-620`) can therefore disagree with `get_replant_advice` (`:2717-2748`) during the day.

**Fix:** publish the stand-derived `crustRain48hMm` alongside the field accumulators in `get_field_status`, and label `rainMmLast48h` as `asOf: 'night'`. Alternatively update the accumulators on every tick, not only at night.

**Re-verified:** night-only write at `agronomy.ts:1508-1510`; field reads at `observability.ts:617-620`; stand-derived read at `observability.ts:2717-2720` (source-verified).

### F-4: Replant economics use hardcoded stand heuristics
`src/farmbench/tools/registry-work-order-planting.ts:785-793` passes `survivingStandFraction: 0.1`, `replantYieldFraction: 0.75`, `populationFactor: 1` to `replantEconomics`, ignoring the actual `emergedPlantsPerAcre`/`targetPlantsPerAcre` and remaining GDD already computed nearby.

**Fix:** derive `survivingStandFraction` from `emergedPlantsPerAcre / targetPlantsPerAcre` and use `remainingSeasonGddForDay(state.clock.day)` (already imported) for feasibility; keep `replantYieldFraction` catalog-derived rather than a literal.

**Re-verified:** `registry-work-order-planting.ts:785-793` still passes the three literals; `remainingSeasonGdd` is already computed at `:772` (source-verified).

### F-5: [INVALIDATED] Crust loss may be double-priced through quality and population
`crustEmergenceFactor` folds stand loss into `physicalQuality` (`src/farmbench/engine/agronomy.ts:1768-1771`) while the reduced `emergedPlantsPerAcre` also drives `populationYieldFactor` (`src/farmbench/engine/timing-curves.ts:810-832`). The same loss can enter yield twice with no reconciliation guard.

**Fix:** pick one settlement channel. Either keep `crustEmergenceFactor` out of `physicalQuality` and let population drive yield, or keep the quality factor and do not feed crust-reduced population into `populationYieldFactor`. Add a test that a single crust event moves yield by the intended one-factor amount.

**Invalidated:** the crust-reduced `emergedPlantsPerAcre` does not feed yield. Harvest population comes from the planting-time `populationFactor` (`crop-completion.ts:1042, 1118`), while `emergedPlantsPerAcre` is persisted (`agronomy.ts:1959`) and consumed only by replant triggers, alerts and telemetry (`observe-alerts.ts:1202-1211`, `crop-completion-harvest.ts:1444-1446`). There is one yield channel (physical quality), not two (source-verified). The inverse gap is filed as NEW-01.

## Low

### F-6: (corrected: latent alias) `crustingStandFactor` hardcodes loam
`src/farmbench/engine/timing-curves.ts:233-245` calls `crustingEmergenceLossFraction(rainMmSincePlanting, 'loam')` regardless of field texture. The alias is advisory, but a caller gets a loam curve on clay.

**Fix:** add a `soilTexture` parameter (defaulting to `'loam'` for compatibility) or remove the alias and migrate callers to `crustingEmergenceLossFraction`.

**Correction:** the alias still hardcodes `'loam'` (`timing-curves.ts:244`), but it now has no in-tree call sites; the live path passes `field.soil.texture` (`crop-zones.ts:1585`). The impact is latent for external callers only (source-verified).
**Improved fix:** delete the exported alias (or add the texture parameter), since migration is already complete in-tree.

### F-7: Crust loss stops once the stand leaves pre-emergence
`preEmergence` is `stage === 'planted' || 'emergence'` (`src/farmbench/engine/crop-zones.ts:1579-1581`). A crust that persists after emergence costs nothing.

**Fix:** if post-emergence crust damage is intended, extend the gate to a bounded post-emergence window; otherwise document at the tool surface that crust loss is emergence-only.

**Re-verified:** `crop-zones.ts:1579-1581` is unchanged (source-verified).

## New findings (enhancement pass)

### NEW-01: Crust-driven population changes never reach yield settlement

- Severity: Medium.
- Evidence class: source-verified.
- Where: `src/farmbench/engine/crop-completion.ts:1042, 1118`,
  `src/farmbench/engine/agronomy.ts:1959`,
  `src/farmbench/engine/crop-operations.ts:2065-2088`.
- Evidence: the stand's `populationFactor` is fixed from the planter at
  planting and later only changed by the incident replant
  (`emergency-response.ts:230`). Crust loss (and its recovery bonus) updates
  `emergedPlantsPerAcre` but never `populationFactor`, and harvest prices
  population from `populationFactor`.
- Impact: the agent is shown an emerged population that no longer matches the
  population the yield actually uses; the crust affects yield only through
  `physicalQuality`. A stand displayed as 10k plants/acre settles like 32k.
- Fix: choose one authority. Either update `populationFactor` whenever
  `emergedPlantsPerAcre` changes and remove `crustEmergenceFactor` from
  `physicalQuality`, or keep quality as the only crust channel and label the
  population readouts as advisory (trigger/telemetry only).
- Regression: positive: a single crust event moves yield by exactly one
  factor, and `emergedPlantsPerAcre`/`populationFactor` agree at harvest;
  negative: a healthy stand's yield is unchanged and the replant trigger still
  fires below threshold.

### NEW-02: `get_replant_advice` lets a feasibility-blind flag override the feasible answer

- Severity: Low.
- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/observability.ts:2747-2750`,
  `src/farmbench/engine/crop-zones.ts:1603-1612`.
- Evidence: `cropWeatherStress` computes `replantRecommended` from the
  population trigger alone (no season feasibility), persists it, and
  `get_replant_advice` returns `stand?.replantRecommended ?? (trigger && feasible)`
  - so the persisted value wins even when `replantFeasible` is false in the
  same payload.
- Impact: late in the season the agent can be told to replant a stand that
  cannot reach maturity, with the contradiction visible in the same response.
- Fix: return `trigger && feasible`, or return both values with a reason code
  (`infeasible-season`, `stale-flag`) and an enabling tool.
- Regression: positive: a thinned stand after the replant deadline reports
  `replantRecommended: false` with `replantFeasible: false`; negative: an early
  thinned stand still reports true.

## Enhancement pass summary

| ID | Original | Disposition |
|---|---|---|
| F-1 | High | Confirmed |
| F-2 | High | Confirmed (extra note on the transient patch) |
| F-3 | Medium | Confirmed |
| F-4 | Medium | Confirmed |
| F-5 | Medium | Invalidated (no population yield channel from crust) |
| F-6 | Low | Corrected (latent alias, no callers) |
| F-7 | Low | Confirmed |
| NEW-01 | — | New (Medium) |
| NEW-02 | — | New (Low) |

Counts: 5 confirmed, 1 corrected, 1 invalidated, 2 new.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F-1 | High | OPEN | `COUNTERFACTUAL_SPECS` still registers `heavy-rain-crusting-farmer` as a `fieldLens` over compaction + soil N (`lifecycle-drivers-environmental.ts:774-781`). No register fix. |
| F-2 | High | OPEN | `crustingRainFieldTransform` still patches `rainMmLast48h` (`lifecycle-drivers-environmental.ts:498`), while crusting reads `rainMmLast24h`/`stand.crustRain48hMm` (`crop-zones.ts:1670-1675`) and `rainMmLast48h` is overwritten nightly (`weather.ts:118-121`). |
| F-3 | Medium | OPEN | Accumulators are still written only on the Night tick (`agronomy.ts:1523-1525`), while `get_field_status` publishes them (`observability.ts:617-620`) beside the tick-fresh stand crust read (`observability.ts:2717-2720`). |
| F-4 | Medium | OPEN | `registry-work-order-planting.ts:785-793` still passes `survivingStandFraction: 0.1`, `replantYieldFraction: 0.75`, `populationFactor: 1`; `remainingSeasonGdd` is already computed at `:772`. |
| F-5 | Medium | BY-DESIGN | Invalidated: harvest population comes from the planting-time `populationFactor` (`crop-completion.ts:1118`), while crust enters yield only through `physicalQuality` (`agronomy.ts:1783-1786`); there is no second population channel. The inverse gap is NEW-01. |
| F-6 | Low | DEFERRED | `crustingStandFactor` still hardcodes `'loam'` (`timing-curves.ts:244`) but has no in-tree callers; prerequisite: an external-caller migration or public-API removal decision for the exported advisory alias. |
| F-7 | Low | OPEN | `preEmergence` is still `stage === 'planted' || 'emergence'` (`crop-zones.ts:1676-1678`); post-emergence crust loss is neither applied nor documented at the tool surface. |
| NEW-01 | Medium | OPEN | Crust updates `emergedPlantsPerAcre` telemetry (`agronomy.ts:1977`) but never `populationFactor`, which harvest uses (`crop-completion.ts:1118`); `crop-operations.ts:2065-2088` updates emerged population only. |
| NEW-02 | Low | OPEN | `observability.ts:2749-2750` still returns `stand?.replantRecommended ?? (trigger && feasible)`, so a persisted flag overrides `replantFeasible: false` in the same payload. |

Counts: 9 dispositioned - 0 fixed, 0 duplicate, 1 by-design, 1 deferred, 7 open, 0 needs-runtime.
<!-- closure-pass:end -->

# Stage 6 — Observation and alerts

## Stage verdict

**Partially functional (source-verified).** Species, noisy pressure, age, confidence, thresholds, active controls and the next enabling tool are disclosed, and alerts respect freshness. However, the status/install surface and field observation leak hidden pressure and an exact field damage factor (DEER-02); there is also no explicit stale-sighting recovery code beyond nulling the pressure, and the top-level catalogue threshold omits the control that priced it.

## Evidence matrix

| Gate / field | Evidence |
|---|---|
| Exposed — scouting tool | `scout_wildlife` (order 91.1, phase `M/A/E`, domain `field_work`) charges `scoutingCostCents(field.acres)`, calls `wildlifeObservation(field, state.clock, seed, 1)`, persists through `recordWildlifeObservation`, and posts the fee to `crop_protection`/`cash` only after a record is actually written. Evidence: `source-verified`. |
| Exposed — status tool | `get_wildlife_status` (order 91.3, phase `*`, readOnly) returns `observedPressure`, `observationAgeDays`, `staleObservation`, `lastObservation`, `seamActive`, `fieldDamageFactor`, `controls` with decayed status and per-control economic fields, and recommendations when no control is active. Evidence: `source-verified`. |
| Freshness | `freshWildlifeObservation` (`wildlife.ts:620`) accepts only records with `0 <= ageDays <= 30`; `observedWildlifePressureStatus` reports `pressure: null`, age and `stale: true` when the latest record is older than 30 days (`wildlife.ts:686`). `wildlifeObservationConfidencePct` is 100 at age 0, 0 at/after the 30-day boundary. Evidence: `source-verified`. |
| Caps | `recordWildlifeObservation` prunes records older than 30 days before enforcing `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12`; over-cap returns `RECORD_CAP_EXCEEDED`. It rejects unknown species with `UNKNOWN_PRODUCT`. Evidence: `source-verified`. |
| Top-level catalogue | `buildObservation` (`observe.ts:870-900`) publishes every control (id, targets, cost, efficacy, persistence, habituation), every species profile (id, name, crops, peak/spread, vulnerable window, damage/animal-day, `economicThreshold: economicThresholdForSpecies(profile.id)`, `flockPhase`), caps, crop value and `enablingTool: 'install_wildlife_control'`. Evidence: `source-verified`. |
| Per-field observation | When `field.wildlife` exists, `observe-alerts.ts:4479-4590` publishes `wildlifeObservation` with noisy `pressure`, `observationAgeDays`, `confidencePct`, `stale`, optional bird damage, a per-species list containing `pressure`, vulnerability days, remaining control, and `threshold {pressure, controlId, controlName, controlCostCentsPerAcre, controlEfficacyPct, controlTargetsOnlySpecies}`, plus installed controls and an `enablingTool: 'get_wildlife_status'`. The block is labeled `basis: 'advisory-projection'`, `settlementInput: false`. Evidence: `source-verified`. |
| Alerts | `wildlifeAlerts` (`wildlife.ts:920`) emits only for fields with a seam and a fresh observation; pressure below 0.30 is silent; otherwise it names the highest observed species, severity `high` at >= 0.55 else `medium`, and chooses `install_wildlife_control` or `scout_wildlife` depending on whether any control is active. At >= 0.55 it also emits a `crop_damage` complaint alert (`requires`/`enablingTool: 'install_wildlife_control'`). Alerts are fanned into `observe-views.ts:7613` with the advisory projection basis. Evidence: `source-verified`. |
| Hidden truth leak | `get_wildlife_status` returns `fieldDamageFactor: wildlifeFieldFactor(field, state.clock, seed)` (exact hidden-derived factor), and when `freshWildlifeObservation` is absent but `field.wildlife` exists it sets `decisionValues = wildlifePressure(seed, state.clock, field)` and publishes recommendations from that hidden map. `observe-alerts.ts:4586` also publishes exact `fieldFactor` whenever `seed` is supplied (the dispatcher always supplies it). See DEER-02. Evidence: `source-verified`. |
| Next enabling tool | Catalogue: `install_wildlife_control`. Per-field block: `get_wildlife_status`. Alerts: `install_wildlife_control` or `scout_wildlife`. `scout_wildlife`'s all-zero unseamed rejection names `plant_field` unconditionally (see DEER-06). Evidence: `source-verified`. |
| Ledger / NAV | Scouting posts one balanced `crop_protection`/`cash` entry after a recorded observation. A no-observation result charges `costCents: 0`. Evidence: `source-verified`. |
| Scheduler / Night | Observation/alert is computed on read; no Night write. Evidence: `source-verified`. |

## Observation contract check

| Contract | Result |
|---|---|
| Noisy pressure, never the hidden draw | Pass for `wildlifeObservation` / `scout_wildlife` values; fail at the status/observation `fieldDamageFactor` seam (DEER-02). |
| Stale sighting reports null, not stale numbers | Pass — `observedWildlifePressureStatus` returns `pressure: null`; `species[].pressure` is null when stale. |
| Species, pressure, threshold, active controls, next tool disclosed | Pass — all five appear in the per-field block / catalogue. |
| Threshold names the priced control | Pass in per-field `species[].threshold`; the top-level catalogue gives only the number, so a caller must look at the field read for the control id. |
| Alerts are advisory, not settlement input | Pass — fan-in labels them `advisory-projection` / `settlementInput: false`. |
| Out-of-season sighting does not invent deer | Pass — deer is `0` outside the seasonal band, and an all-zero unseamed field is left unchanged. |

## Gate checklist

| Gate | Result |
|---|---|
| Exposed | Pass — three tools, three surfaces. |
| Reachable | Pass — phase and state allow the reads/writes. |
| Executed | Pass by source trace; no runtime probe. |
| Effective | Partial — observations drive decisions, but accept hidden truth on stale/no-observation paths. |
| Observable | Partial — comprehensive fields, but hidden factor leaks and no dedicated stale-refresh code. |
| Settled / durable | Pass — cap 12 and 30-day age enforced, no state corruption. |
| Repeatable / economical | Observation repeatability by deterministic seed; economics fails (DEER-01). |

## Findings tied to this stage

- **DEER-02** — High, exact `fieldDamageFactor` and hidden-pressure recommendations.
- **DEER-06** — Low, misleading `enablingTool` on `NO_WILDLIFE_OBSERVATION`.

# Stage 2 — Seedbank and carryover

**Scope:** trace `createAgronomySystem` into `advanceWeedSeedbank` and
`decayHerbicideCarryover`; verify escape/control events, cover-crop effects,
organic-matter decay, per-tick versus per-day units, and persistence across the
year boundary.

**Stage result (static):** the tick is live and persists across the year
boundary. The projection readout is approximate (F-41-2).

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Exposed — tick system | agronomy is assembled in `createStandardSystems` with a fixed field-scan parameter | `src/farmbench/engine/systems.ts#createStandardSystems`; `src/farmbench/engine/agronomy.ts#createAgronomySystem` | source-verified |
| Reachable | system runs on every tick; no portal or domain gate | `createAgronomySystem` | source-verified |
| Executed — escape/control | each field computes `weedControl = weededRecently(...)` (21-day freshness window), then `advanceWeedSeedbank({ current, escaped, controlled: false, coverCrop, days: 1/4 })` | `src/farmbench/engine/soil.ts#advanceWeedSeedbank`; `src/farmbench/engine/agronomy.ts#weededRecently`, `WEED_CONTROL_FRESHNESS_DAYS = 21` | source-verified |
| Executed — carryover decay | `decayHerbicideCarryover(current, field.soil.organicMatterPct, 1/4)` | `src/farmbench/engine/soil.ts#decayHerbicideCarryover` | source-verified |
| Units | `days = 1 / AGRONOMY_TICKS_PER_DAY` (4 ticks/day). Escape growth 0.06/day, baseline 0.01/day, control −0.18/event, cover −0.05/day; carryover daily rate `min(0.5, 0.02 + OM% * 0.006)` applied as `(1 − daily) ** days` | `agronomy.ts`, `soil.ts` | source-verified |
| Cover crop | `coverCrop: cropStand.cropId === 'cover_mix' || 'alfalfa'` reduces seedbank 0.05/day. Cover termination applies `residueFateWeedSeedbankFactor` (default 0.85) | `agronomy.ts`; `src/farmbench/engine/crop-operations.ts#applyCoverTermination` | source-verified |
| Engine mutation — control | spray completion lowers/raises `weedSeedbank` by efficacy; mechanical completion calls `mechanicalSeedbankAfter`; till multiplies by `weedMultiplier` 0.6–1 | `crop-operations.ts` spray completion, weed completion, till completion; `application-constraints.ts#mechanicalSeedbankAfter` | source-verified |
| Engine mutation — carryover add | spray completion adds `(appliedRate / label.maxRate) * 0.25 + (underDosed ? 0.1 : 0)` | `crop-operations.ts` spray completion | source-verified |
| Scheduler/Night caller | `createAgronomySystem` is a scheduled `TickSystem`; its Night branch also calls `weedCompletionCharges` and `settleAgronomyCharges` | `agronomy.ts` (end of `run`) | source-verified |
| Persisted state | `field.weedSeedbank`, `field.herbicideCarryover` are written into the returned field each tick and survive the year boundary (no reset on rollover) | `src/farmbench/engine/state/field-state.ts`; `agronomy.ts` | source-verified |
| Invariants | `assertFieldChemicalState` rejects non-finite or out-of-0..1 seedbank/carryover | `src/farmbench/engine/state/invariants.ts#assertFieldChemicalState` | source-verified |
| Observation/alert | `weedRisk` (seedbank, stage, carryover, projection, alerts); `weedManagementAlerts` (`weed:*:seedbank`, `weed_projection:*:seedbank`, `weed:*:carryover`); projection includes `herbicideCarryoverBand`, `herbicidePlantBackDays`, `herbicideDaysToSafe` (walks `decayHerbicideCarryover` daily) | `observability.ts`; `observe-views.ts`; `observe-alerts.ts#weedManagementAlerts` | source-verified |
| Plant-back gate | `plant_field` refuses `PLANT_BACK_RESIDUE` while `carryoverPlantBackDays(0.0–1.0) = round(carryover * 30)` days have not elapsed since the last completed spray | `field-work.ts` `plant_field` wrapper; `application-constraints.ts#carryoverPlantBackDays`, `#carryoverPlantBackMet` | source-verified |
| Ledger/NAV | no direct ledger entry in these helpers; the effects reach yield via `soilMemoryYieldFactor` (weed −0.15×seedbank, carryover −0.10×carryover) in the quality product | `src/farmbench/engine/yield.ts#soilMemoryYieldFactor`; `agronomy.ts` `physicalQualityRaw` | source-verified |

## Trace notes

- **Per-tick vs per-day.** `advanceWeedSeedbank` takes an explicit `days`
  argument; the agronomy pass passes `1/4` per tick so escaping growth is
  ~0.06/day and the idle baseline ~0.01/day. `decayHerbicideCarryover` uses
  `(1 − daily) ** days`, so four `1/4` ticks compose to one daily decay.
- **Escape condition.** `escaped = stand !== undefined && !weedControl &&
  stand.stage !== 'failed'`, i.e. a planted, un-weeded, non-failed stand
  accumulates escapes. Bare ground (no stand) never escapes — it accrues only
  the 0.01/day baseline, so a bare field still drifts upward.
- **Control is completion-driven.** The tick never passes `controlled: true`;
  control happens exactly once at order completion (mechanical) or spray
  completion, and `weededRecently` merely suppresses escape growth for 21 days.
- **Cross-year persistence.** Neither helper resets at day 365; `field.weedSeedbank`
  and `field.herbicideCarryover` carry over, and the spray resistance model
  (`fieldMoaResistanceDetail`) also reads completed prior-year sprays.

## Gaps

- F-41-2: `projectWeedSeedbank` models fixed per-season event counts rather
  than the live per-tick rates and its status callers pass `controlsPerSeason: 0`.

---

## Post-remediation note (2026-12-31)

F-41-2 is implemented (2026-12-31): the projection publishes `projectionBasis` from `weedSeedbankProjectionBasis` and the alert uses the same escapes=1/controls=0 cadence as the status read.

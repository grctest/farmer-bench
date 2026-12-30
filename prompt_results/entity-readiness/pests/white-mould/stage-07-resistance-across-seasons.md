# Stage 7 — Resistance across seasons

## Scope

Verify `resistanceFactorAfterSpray` (`RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, +0.05 tank-mix conflict) is live in `agronomy.ts` and `spatial-nutrients-spray-health.ts`, while `projectResistanceTrajectory` remains advisory; confirm repeated same-mode sprays on soybean persist a real penalty or honestly report the gap.

## Evidence matrix

| Gate | Detail | Source | Evidence |
|---|---|---|---|
| Constants | `RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, `RESISTANCE_SPRAY_GATE = 0.9` | `application-constraints.ts:1800-1812` | source-verified |
| Update math | `resistanceFactorAfterSpray`: +0.15 under-dose, +0.1 per same-mode pass from streak 2, +0.05 tank-mix conflict, rounded/clamped 0..1 | `application-constraints.ts:1814-1837` | source-verified |
| Live caller — field | `fieldMoaResistanceDetail` replays every completed `spray_field` order in completion order (prior years then current year), resetting the same-mode streak on a year boundary and reducing on mechanical passes | `agronomy.ts:627-770` | source-verified |
| Live caller — zone | zoned harvest path applies `resistanceFactorAfterSpray(priorResistance, {underDosed, sameModeStreak: sprayApplications>=2 ? 2 : 0, ...})` per zone and persists `resistanceByMoa` | `spatial-nutrients-spray-health.ts:872-893` | source-verified |
| Live penalty | `fieldMoaResistance` is passed into `fieldPestQuality` as `sprayResistance` and cuts treated efficacy (`max(0.5, 1 − clamp(0,0.5,resistance)) × sprayEfficacy`) | `agronomy.ts:1748-1766`, `1095-1114` | source-verified |
| Live gate | `sprayResistanceDecision` refuses further spray at `resistance >= 0.9` with `RESISTANCE_LIMIT` | `field-work-resistance.ts:37-42`, `250-262` | source-verified |
| Carry across seasons | `priorYearSpraysByMode` includes all completed seasons before the latest completion year and iterates year-by-year, so resistance persists across years while the streak resets | `agronomy.ts:552-600`, `645-735` | source-verified |
| Invariant | `assertFieldChemicalState` asserts `fieldMoaResistance` in 0..1 for every field | `invariants.ts:763-768` | source-verified |
| Advisory projection | `projectResistanceTrajectory` has one production caller, `get_spray_stop_status` (`resistanceTrajectory`), and is never a settlement input | `observability.ts:3031-3035`; `pests.ts:1308` | source-verified |
| Harvest caution | For disease profiles the harvest `infectionPressure` reduction is a flat `0.3`; resistance does not degrade that factor (only the daily `pestQuality` path and the spray gate consume it) | `crop-zones.ts:2093-2110` | source-verified (F-04) |

## Trace

1. A completed `spray_field` order stores `productId`, `rateLPerAcre`, `tankMixIds` and `modeOfAction`.
2. `fieldMoaResistanceDetail` reads completed orders for the field, replays `resistanceFactorAfterSpray` per mode in completion order, and resets the same-mode streak at each year boundary.
3. The peak factor feeds `fieldPestQuality` (reducing treated efficacy) and `sprayResistanceDecision` (refusing a pass at ≥0.9).
4. Zoned fields persist a per-zone `resistanceByMoa` through the same math.
5. A second soybean season replays the prior year's completed sprays first, so resistance carries forward.
6. `get_spray_stop_status` publishes a 3-season projection; this is illustrative only.

## Verdict

**Functional (source-verified).** Same-mode resistance compounds across seasons from state, is enforced at the spray gate and penalises treated quality, and the invariant bounds it. The only gap is that the disease harvest factor does not consume the resistance value (F-04).

## Findings

- F-04 (Medium): resistance is not folded into the harvest disease factor.

## Loop trace (required fields)

| Element | Value | Source | Evidence |
|---|---|---|---|
| Public tool/action | `spray_field`; read `get_spray_stop_status` (`observe`, `*`) | `field-work.ts:348`; `observability.ts:2976` | source-verified |
| Exact schema | `spray_field` fallback keys; `get_spray_stop_status` fallback `fieldId` | `input-schema-fallbacks.json` | source-verified |
| Registration / availability predicate | order 15; order 1.96; phase gating as above | `registry.ts:1092` | source-verified |
| Handler | `spray_field` → recorded mode + work order; `get_spray_stop_status` → `projectResistanceTrajectory` | `field-work.ts:348`; `observability.ts:3031` | source-verified |
| Engine mutation | `fieldMoaResistanceDetail` replays completed work orders through `resistanceFactorAfterSpray`; zoned path writes `zone.resistanceByMoa` | `agronomy.ts:645-735`; `spatial-nutrients-spray-health.ts:872` | source-verified |
| Scheduler / Night caller | recomputed on the agronomy/observation path at each read; not a separate night mutation | `agronomy.ts:1748`; `observe-alerts.ts:4770` | source-verified |
| Persisted state & invariants | derived from `state.workOrders`; `assertFieldChemicalState` bounds `fieldMoaResistance` 0..1 | `invariants.ts:763-768` | source-verified |
| Observation / alert | field resistance detail and `nextSameModeFactor` | `observe-alerts.ts:4765-4810` | source-verified |
| Ledger / NAV settlement | none (resistance is a behavioural modifier, not a posting) | — | source-verified |
| Exact source symbol | `resistanceFactorAfterSpray`, `fieldMoaResistance`, `projectResistanceTrajectory` | `application-constraints.ts:1814`; `agronomy.ts:627`; `pests.ts:1308` | source-verified |
| Evidence class | source-verified | — | — |

# 6. Trajectory

**Stage verdict: partially functional (source-verified).** `fieldMoaResistance` is a real, live reconstruction from completed work orders with year-boundary streak reset, under-dose and tank-mix increments, and permanent multi-season persistence (the per-mode map carries across years). The gate that consumes it is wrong: it blocks on the field-wide peak rather than the incoming product's mode, so rotating to a fresh chemistry is refused once any mode saturates (IPM-04). `projectResistanceTrajectory` has a live caller but compounds the same-mode streak across seasons without the live reset (IPM-05).

## Scope

`fieldMoaResistance` vs `projectResistanceTrajectory`; same-mode streak resets, under-dose / tank-mix increments, gate threshold, multi-season persistence, live callers.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `get_field_status` resistance block; `get_work_windows` `resistanceTrajectory`; `spray_field` refusal `RESISTANCE_LIMIT`; `scout_field` returns `resistance` and `resistanceLimit`; `get_observation` `resistanceRisk`. | source-verified |
| Reachable | Any field with a completed spray; and any field for the trajectory read (computed from `sprayResistanceDecision(state, field.id)`). | source-verified |
| Executed | `fieldMoaResistanceDetail` reads completed work orders for the field, rebuilds prior years (with `priorYearSpraysByMode`) then current year in completion order, and applies `resistanceFactorAfterSpray`. | source-verified |
| Effective | `sprayThresholdBlock` blocks on `sprayResistanceDecision(state, fieldId).blocked` = `peak >= 0.9` (`RESISTANCE_SPRAY_GATE`); `fieldPestQuality` downgrades the spray reset by `min(0.5, resistance)`. | source-verified |
| Observable | `resistanceRisk.sameModeResistance` (0..1), `warn` (>0), `trip` (>=1, unreachable given the 0.9 gate — see note), `scoutingVisibleResistance`. | source-verified |
| Settled | Recomputed each tick from persisted completed orders (no separate mutable counter to drift); `invariants.ts#assertFieldChemicalState` checks 0..1. | source-verified |

## Trace

- **Live calculation.** `engine/agronomy.ts#fieldMoaResistanceDetail(workOrders, fieldId)`:
  - `priorYearSpraysByMode` finds `currentYear = max(completion years)`; prior-year loops reset `priorStreak` at each year boundary.
  - Current-year loop: streak increments on same `sprayModeOfAction`, resets on mode change; mechanical (`operation === 'weed'`) passes subtract `MECHANICAL_RESISTANCE_RELIEF_PER_PASS = 0.1` from every mode.
  - `resistanceFactorAfterSpray(current, {underDosed, sameModeStreak, tankMixConflict})` adds +0.15 under-dose, +0.1×(streak−1) for streak ≥ `RESISTANCE_SAME_MODE_TRIP` (2), +0.05 tank-mix conflict, clamped 0..1.
  - Per-mode map persists across years (the prior-year orders seed the same map), so a resistant mode stays high in later seasons.
- **Projection.** `engine/pests.ts#projectResistanceTrajectory({initial, seasons, sameModeUsesPerSeason, underDosed, tankMixConflict})` keeps a single `streak` counter across the whole loop and never resets it at a season boundary, so season 2 begins at streak 3+ and jumps faster than the live model. Live caller: `registry/observability.ts` (order ~`get_work_windows`) publishes `resistanceTrajectory = projectResistanceTrajectory({initial: current resistance, seasons: 3, sameModeUsesPerSeason: 2})`. It is **not** surfaced on `get_field_status` or the pest desk.
- **Gate.** `sprayResistanceDecision(state, fieldId)` = `{resistance: fieldMoaResistance(...) /* peak */, blocked: peak >= 0.9}`; it is called without a product id from `sprayThresholdBlock`. There is no per-mode check anywhere in creation/activation. Consequence: once any one mode reaches 0.9, **all** sprays are refused with `RESISTANCE_LIMIT`, including the different-mode product the scouting advice tells the agent to use ("rotate mode of action before another spray pass").
- **Under-dose / tank-mix trust boundary.** Both flags are re-derived from the persisted `effectData.rateLPerAcre`, `productId` label max, and `tankMixIds` in `sprayResistanceFlags`; no caller labels or precomputed flags are trusted.
- **Persistence / invariants.** Rebuilt from work orders; no persisted aggregate to corrupt. `assertFieldChemicalState` bounds the peak.
- **Ledger / NAV.** None (resistance is a risk state).
- **Exact symbols.** `agronomy.ts#fieldMoaResistance`, `agronomy.ts#fieldMoaResistanceDetail`, `application-constraints.ts#resistanceFactorAfterSpray`, `application-constraints.ts#RESISTANCE_SPRAY_GATE`, `pests.ts#projectResistanceTrajectory`, `field-work-resistance.ts#sprayResistanceDecision`, `field-work-resistance.ts#sprayThresholdBlock`, `observability.ts#get_work_windows`.

## Notes

- `resistanceRisk.trip` (`>= 1`) is never reachable through rotation because `sprayThresholdBlock` refuses at 0.9 before the value can reach 1; the exposure is only via `get_field_status` after legacy states.
- The projection's `underDosed` / `tankMixConflict` flags are caller inputs (advisory), unlike the live path which derives them.

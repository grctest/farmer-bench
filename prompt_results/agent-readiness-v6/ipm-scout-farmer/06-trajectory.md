# Stage 6 — Trajectory

**Verdict: Partially functional.**

The live resistance trajectory is real and persisted: `fieldMoaResistance` rebuilds per-mode resistance from *completed* spray work orders in completion order, resets the same-mode streak at year boundaries, applies under-dose and tank-mix increments, and lets completed mechanical weed passes relieve accumulated pressure. The same value gates new sprays through `sprayResistanceDecision` (threshold 0.9) and is published in observations. The generic `projectResistanceTrajectory` reproduces the same per-season arithmetic but has no live caller or tool surface, and the published per-pass accrual constant applies only to weed passes, not to the spray trajectory used here.

## Evidence matrix

| Claim | Public tool / action | Handler / engine symbol | Evidence class | Result |
| --- | --- | --- | --- | --- |
| Live resistance is rebuilt from completed orders | `spray_field` gate, `get_observation` | `agronomy.ts#fieldMoaResistance` over `state.workOrders` status `complete` | source-verified | Pass |
| Same-mode streak resets on rotation and year boundary | — | `fieldMoaResistance` `lastMode`/`streak`, `priorYearSpraysByMode` per-year reset | source-verified | Pass |
| Under-dose increments are applied | `spray_field` gate | `sprayResistanceFlags` → `resistanceFactorAfterSpray` (+0.15 under-dose) | source-verified | Pass |
| Tank-mix conflict increments are applied | `spray_field` gate | `firstTankMixConflict` → `resistanceFactorAfterSpray` (+0.05) | source-verified | Pass |
| Gate threshold is specific | `spray_field` | `SPRAY_RESISTANCE_GATE = 0.9`, `RESISTANCE_LIMIT` with enabling tool | source-verified | Pass |
| Mode is state-derived, not caller label | `spray_field` | `withRecordedSprayMode` stores `productMode`; `sprayModeOfAction` reads stored mode then product | source-verified | Pass |
| Multi-season persistence via work orders | — | `priorYearSpraysByMode` folds all prior-year completed orders, then current-year orders | source-verified | Pass |
| Mechanical weed passes relieve resistance | `start_work_order operation=weed` | `fieldMoaResistance` subtracts `MECHANICAL_RESISTANCE_RELIEF_PER_PASS = 0.1` per completed weed pass | source-verified | Pass |
| Resistance is observable with the last spray | `get_observation` | `observe-alerts.ts#sprayResistance` (`sameModeResistance`, `lastSpray`, `basis: persisted-state`) | source-verified | Pass |
| Advisory alerts use the same live value | `get_field_status` | `observe-alerts.ts#weedManagementAlerts` `fieldMoaResistance`, severity ≥0.5/≥0.9 | source-verified | Pass |
| Projection has a live caller / tool surface | — | `projectResistanceTrajectory` appears only at its definition in `src/`; no registry entry | source-verified | **Fail** (IPM-08) |
| Published per-pass accrual applies to sprays | — | `RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS` used only in `resistanceStampAfterPass`, called by `weedResistanceForOrder` (weed passes), not by `fieldMoaResistance` | source-verified | **Fail** (IPM-09) |

## Full trace

### 1. Exposed

No trajectory tool exists. The live value is surfaced inside `get_observation` (`sprayResistance` block) and `get_field_status` (`weed:` alerts) rather than as a dedicated action. `projectResistanceTrajectory` is an engine helper only. **source-verified.**

### 2. Reachable

Reachable indirectly: any agent that calls `get_observation` after a completed spray sees the rebuilt resistance and last spray's mode. The gate is reachable at `spray_field` booking; after IPM-01's gap, a queued spray bypasses the gate at activation. **source-verified.**

### 3. Executed / mutation

`fieldMoaResistance` is a pure rebuild over work orders, called from `sprayResistanceDecision` (booking gate), `scout_field`, observation builders, and `agronomy.ts` settlement. The mutation that feeds it is `applySprayWorkOrderCore` stamping `sprayApplications`, `sprayRateByProduct` and `modeOfAction` on the effect; under-dose/tank-mix flags are re-derived at read time from the stored effect via `sprayResistanceFlags`. No separate trajectory state exists. **source-verified.**

### 4. Effective

At a 0.9 peak, `sprayThresholdBlock` returns `RESISTANCE_LIMIT`, refusing further chemistry with an actionable enabling tool. At ≥0.5, observations raise a medium/high resistance alert. Because rotation resets the streak, a farmer alternating modes keeps every mode's factor at 0 (first use of a mode has `sameModeStreak = 1` and `resistanceFactorAfterSpray` adds nothing until streak ≥ 2), so the treadmill is avoidable exactly as advertised. **source-verified.**

### 5. Observable and recoverable

`pipe`: resistance, mode, last spray id/product/day, basis and enabling tool are all in the observation. Mechanical weeding is the documented relief path; `manage_sprayer clean` is named on weed-resistance notices. **source-verified.**

### 6. Settled and durable

Resistance is derived from persisted work orders rather than a mutable counter, so it survives ticks, phases and the year boundary as long as work orders are retained; `priorYearSpraysByMode` explicitly folds prior-year completions. Invariants do not assert a resistance value because none is stored. **source-verified.**

### 7. Repeatable and economical

Both `fieldMoaResistance` and `projectResistanceTrajectory` are pure and deterministic. No fixed-seed multi-season run was executed; the claim that a 365-day season can rotate modes without tripping the gate is **source-derived** (streak logic) but **not runtime-probed**. **source-verified** for determinism.

## Issues

- IPM-08 (Low): `projectResistanceTrajectory` is dead with no tool surface; the agent cannot compare a hypothetical multi-season path with live `fieldMoaResistance`.
- IPM-09 (Low): `crops.md` advertises a per-pass accrual for sprays that the live spray trajectory does not implement; the accrual helper is scoped to weed passes.

# Findings and fixes — infrastructure and automation

## Resolved since prior audit

No prior `prompt_results/consequences/equipment/14-infrastructure-and-automation/` existed, so there are no prior findings to mark resolved or still-open.

## F14-1 (High) — Predation risk does not consume fence/gate failure

- **Source:** `src/farmbench/engine/predation.ts:368` `predationRisk(seed, herd, clock, state?)` reduces risk only by `herd.predation.controls` (`:403-409`), assigned guardian herds (`:410-417`), disposal method, carcass attractant and bedding hygiene (`:418-426`). It never reads `failedInfrastructureKinds(state, ...)` (`infrastructure-assets.ts:1203`) or the `perimeter_fence` structure condition.
- **Caller chain:** `advancePredationNight` (`:666`) → `predationRisk` (`:699`); `predationRiskView` (`:452`) for the agent view.
- **Persisted before/after:** a failed `fence`/`gate` asset (or `perimeter_fence` at condition ≤ 20) leaves `predation.probability` unchanged; only `theftExposureFactor` (finance) and pasture-assignment refusal consume fence failure.
- **Ledger/NAV effect:** predator kills (`head` loss + herd value) are not increased by a broken enclosure, so the economic consequence of deferred fence maintenance is understated.
- **Evidence class:** source-verified. (The `lat.md/land-water.md` sentence "failed enclosure → livestock escape/predation (`predationRisk`)" is not implemented in `predationRisk`.)
- **Fix:** in `predationRisk`, compute an enclosure factor from `infrastructureKindFactor(state, 'fence')` and `('gate')` plus the `perimeter_fence` structure condition (`structureProvidesService`), and multiply the final probability (clamped to the existing 0.2 ceiling). Name `repair_infrastructure_asset`/`repair_structure` in the predation alert.
- **Regressions:** positive — a healthy enclosure with a guardian keeps the current low risk. Negative — a failed fence raises nightly risk and the alert names the repair tool.

## F14-2 (Low) — Night predation prices the pre-decay hygiene state

- **Source:** `predation.ts:679-699`: `decayed` bedding/pest is persisted via `withPredation`, but `predationRisk(seed, herd, clock, state)` is computed from the original `state` (and the original `herd`), so this night's bedding decay does not affect this night's risk.
- **Caller chain:** `advancePredationNight`.
- **Persisted before/after:** `beddingConditionPct` drops 1.5 (floor 40) and `pestCount` may rise; risk uses the pre-drop values.
- **Ledger/NAV effect:** one-night lag; negligible but a correctness/ordering defect.
- **Evidence class:** source-verified.
- **Fix:** compute risk from the updated herd/`next` state after the decay write.
- **Regressions:** positive — one night's risk is unchanged at steady bedding. Negative — a night with a fresh 1.5-point drop is priced.

## F14-3 (Low) — `automationLoadWithinBackup` disagrees with `powerAvailable` on generator condition

- **Source:** `automation-assets.ts:289` `automationLoadWithinBackup` tests `power.generatorKw >= automationLoadKw(state)` only; `power-system.ts:215` `powerAvailable` requires `generatorUsable` and `generatorKw * generatorInfrastructureFactor >= installedAutomationLoadKw`.
- **Caller chain:** status/automation checks vs Night automation gating.
- **Persisted before/after:** a failed/low-condition generator asset can make `automationLoadWithinBackup` return true while `powerAvailable` is false.
- **Ledger/NAV effect:** none directly; a misleading status readout.
- **Evidence class:** source-verified.
- **Fix:** have `automationLoadWithinBackup` delegate to `powerAvailable`/`generatorUsable` and the same load function, so one authority decides.
- **Regressions:** positive — healthy grid still returns true. Negative — a failed generator returns false regardless of nameplate kW.

## F14-4 (Low) — Two implementations of automation load

- **Source:** `automation-assets.ts:278` `automationLoadKw` and `power-system.ts:155` `installedAutomationLoadKw` both reduce the same asset list. They currently agree because `AUTOMATION_POWER_KW` is derived from `AUTOMATION_ASSET_PROFILES` (`automation-profiles.ts:181-187`), but the duplication is a drift hazard.
- **Caller chain:** `automationLoadWithinBackup` / `powerAvailable` / `powerLoadSheddingPolicy`.
- **Persisted before/after:** none today.
- **Ledger/NAV effect:** none today; a future profile change could split them.
- **Evidence class:** source-verified.
- **Fix:** delete one and delegate the other to a single exported function.
- **Regressions:** positive — existing load figure is unchanged. Negative — no second table can diverge.

## Positive controls observed

- `infrastructureOverdueDays` (`infrastructure-service.ts:103`) anchors on persisted registration/inspection year so overdue days do not reset at rollover.
- `infrastructureKindFactor` (`:193`) applies a published per-kind failure floor; pump/well/generator floor 0 means failure really stops service.
- `applyInfrastructureServiceDerates` (`:259`) persists the derate onto `field.drainage.assetServiceFactor` and `field.infrastructureServiceFactor`, consumed by tile drainage.
- `infrastructureFieldGate` (`:319`) blocks field work only for failed access/drainage kinds and names failed ids, kinds and `repair_infrastructure_asset`.
- `pumpDependentOrdersGate` (`infrastructure-assets.ts:2587`) is shared by order-time irrigation (`field-work-irrigation-gates.ts:46`), stock water (`water-operations.ts:269`) and Night exposure (`applyPumpDependentOrderExposure`, `:2720`).
- `stampDrainageRunoff` persists FIFO-capped runoff stamps with spread field ids and a named recovery (`:2630`, called at `:3247`); `drainageRunoffStampsFor` is the read authority (`:2700`).
- `advancePredationNight` bounds events (`MAX_PREDATION_EVENTS`), bedding floor 40 and pest cap 8 (`predation.ts:681-698`).

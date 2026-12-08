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
- **Improved fix:** the multiply-by-factor shape above is backwards. `infrastructureKindFactor` returns 1 for a healthy asset and a value ≤ 1 for a failed one (fence floor 0.6, `INFRASTRUCTURE_SERVICE_DERATES` at `infrastructure-service.ts:161-177`), so multiplying the probability by it would *reduce* predation risk when the fence fails. Use an exposure multiplier instead: `exposure = 1 + (1 - enclosureService) * ENCLOSURE_EXPOSURE_WEIGHT` (with `enclosureService` = product of fence/gate service, or 0 when `failedInfrastructureKinds` names fence/gate), and multiply `risk * (1 - reduction) * ... * exposure` before the 0.2 clamp. Also note that the opening `perimeter_fence` structure (`scenario.ts:161`) is read by no source file today (grep finds only its definition), so wiring `structureProvidesService` here would be its first consumer; if that is out of scope, gate on the infrastructure fence/gate assets only and say so.
- **Regressions:** positive — a healthy enclosure with a guardian keeps the current low risk. Negative — a failed fence raises nightly risk and the alert names the repair tool; a failed fence never lowers risk.

## F14-2 (Low) — Night predation prices the pre-decay hygiene state

- **Source:** `predation.ts:679-699`: `decayed` bedding/pest is persisted via `withPredation`, but `predationRisk(seed, herd, clock, state)` is computed from the original `state` (and the original `herd`), so this night's bedding decay does not affect this night's risk.
- **Caller chain:** `advancePredationNight`.
- **Persisted before/after:** `beddingConditionPct` drops 1.5 (floor 40) and `pestCount` may rise; risk uses the pre-drop values.
- **Ledger/NAV effect:** one-night lag; negligible but a correctness/ordering defect.
- **Evidence class:** source-verified.
- **Fix:** compute risk from the updated herd/`next` state after the decay write.
- **Regressions:** positive — one night's risk is unchanged at steady bedding. Negative — a night with a fresh 1.5-point drop is priced.
- **Re-verified:** `predation.ts:679-699` (source-verified): decay is written to `next` at `:694`, then `predationRisk(seed, herd, clock, state)` at `:699` uses the loop's original `herd`/`state`.

## F14-3 (Low) — `automationLoadWithinBackup` disagrees with `powerAvailable` on generator condition (scope corrected)

- **Source:** `automation-assets.ts:289` `automationLoadWithinBackup` tests `power.generatorKw >= automationLoadKw(state)` only; `power-system.ts:215` `powerAvailable` requires `generatorUsable` and `generatorKw * generatorInfrastructureFactor >= installedAutomationLoadKw`.
- **Correction:** the disagreement is broader than generator condition. `automationLoadWithinBackup` also ignores `generatorUsable`'s fuel (`generatorFuelL <= 0`), `autoTransfer`, and the `generator_auto_transfer` asset condition (`power-system.ts:132-152`). Night automation gating ANDs both functions (`automation.ts:519,704,758`), so there is no behavioural defect at Night; the misleading value is the standalone status readout (`tools/registry/operations.ts:766`, `observe-views.ts:1588`).
- **Caller chain:** status/automation checks vs Night automation gating.
- **Persisted before/after:** a failed/low-condition generator asset can make `automationLoadWithinBackup` return true while `powerAvailable` is false.
- **Ledger/NAV effect:** none directly; a misleading status readout.
- **Evidence class:** source-verified.
- **Fix:** have `automationLoadWithinBackup` delegate to `powerAvailable`/`generatorUsable` and the same load function, so one authority decides.
- **Regressions:** positive — healthy grid still returns true. Negative — a failed generator returns false regardless of nameplate kW, and a dry generator is not reported as backed up.
- **Re-verified:** `automation-assets.ts:289-293`; `power-system.ts:132-152,215-224`; `automation.ts:519` (source-verified).

## F14-4 (Low) — Two implementations of automation load

- **Source:** `automation-assets.ts:278` `automationLoadKw` and `power-system.ts:155` `installedAutomationLoadKw` both reduce the same asset list. They currently agree because `AUTOMATION_POWER_KW` is derived from `AUTOMATION_ASSET_PROFILES` (`automation-profiles.ts:181-187`), but the duplication is a drift hazard.
- **Caller chain:** `automationLoadWithinBackup` / `powerAvailable` / `powerLoadSheddingPolicy`.
- **Persisted before/after:** none today.
- **Ledger/NAV effect:** none today; a future profile change could split them.
- **Evidence class:** source-verified.
- **Fix:** delete one and delegate the other to a single exported function.
- **Regressions:** positive — existing load figure is unchanged. Negative — no second table can diverge.
- **Re-verified:** `automation-assets.ts:278-286`, `power-system.ts:155-162`, `automation-profiles.ts:181-190` (source-verified).

## Positive controls observed

- `infrastructureOverdueDays` (`infrastructure-service.ts:103`) anchors on persisted registration/inspection year so overdue days do not reset at rollover.
- `infrastructureKindFactor` (`:193`) applies a published per-kind failure floor; pump/well/generator floor 0 means failure really stops service.
- `applyInfrastructureServiceDerates` (`:259`) persists the derate onto `field.drainage.assetServiceFactor` and `field.infrastructureServiceFactor`, consumed by tile drainage.
- `infrastructureFieldGate` (`:319`) blocks field work only for failed access/drainage kinds and names failed ids, kinds and `repair_infrastructure_asset`.
- `pumpDependentOrdersGate` (`infrastructure-assets.ts:2587`) is shared by order-time irrigation (`field-work-irrigation-gates.ts:46`), stock water (`water-operations.ts:269`) and Night exposure (`applyPumpDependentOrderExposure`, `:2720`).
- `stampDrainageRunoff` persists FIFO-capped runoff stamps with spread field ids and a named recovery (`:2630`, called at `:3247`); `drainageRunoffStampsFor` is the read authority (`:2700`).
- `advancePredationNight` bounds events (`MAX_PREDATION_EVENTS`), bedding floor 40 and pest cap 8 (`predation.ts:681-698`).

## New findings (enhancement pass)

## NEW-01 (Medium) — Predation silently stops forever once a herd reaches the event cap

- **Source:** `src/farmbench/engine/predation.ts:114` `MAX_PREDATION_EVENTS = 24`; `advancePredationNight` skips the herd when `current.events.length >= MAX_PREDATION_EVENTS` (`:696-698`); events are only ever appended (`:740`) and are never pruned (grep over `src/farmbench` finds no slice/filter/removal of `predation.events`; the tool at `tools/registry/predation.ts:150` only returns them).
- **Caller chain:** `advancePredationNight` → cap check → `continue`; `predationRiskView` (`:452-477`) keeps advertising `nightlyRiskPct` from `predationRisk`, which does not know about the cap.
- **Persisted before/after:** on the 25th lifetime event the herd's `predation.events` stays at 24 and no further kill/injury draw ever runs for that herd; the stored risk view still shows the same nightly probability.
- **Ledger/NAV effect:** after the cap, the herd's predation loss and the economic value of fence/guardian upkeep silently go to zero; the agent sees risk but can never be hit.
- **Evidence class:** source-verified.
- **Fix:** bound retained history without bounding the mechanic: keep the newest events (`events: [...current.events, event].slice(-MAX_PREDATION_EVENTS)`) or prune disposed events, and let the draw always run. If history length is deliberately a lifetime cap, surface `predationCapped: true` in `predationRiskView` and the alert so the risk readout cannot lie.
- **Regressions:** positive — a herd with 24 old events can still suffer a kill and the event list stays bounded. Negative — the array length never exceeds 24, and the risk view and the Night draw agree.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| F14-1 | Confirmed; fix improved (multiplier direction was wrong; perimeter_fence has no consumer) |
| F14-2 | Confirmed |
| F14-3 | Confirmed; scope corrected (also fuel/auto-transfer/transfer-asset condition; status-only impact) |
| F14-4 | Confirmed |
| NEW-01 | New (predation event cap permanently disables predation) |

Counts: confirmed 4, corrected 1, invalidated 0, new 1.

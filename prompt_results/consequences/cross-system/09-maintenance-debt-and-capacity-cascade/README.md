# Consequence audit 09 - maintenance debt and capacity cascade

## Scope

How deferred upkeep becomes breakdown, missed windows, lost enterprise capacity and revenue loss: overdue service or skipped repair -> degraded machine -> queue stall -> shared crew/machine capacity loss -> replacement decision -> debt carried into the next season.

This is a static, source-first audit of `src/farmbench/**` in `/workspace/farmer-bench`, read against `lat.md/` (all non-test top-level docs, with `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `machinery-labor.md`, `finance.md`, `finance-night.md`, `scheduler.md`, `scoring.md` and `invariants.md` used as the implementation map), root `README.md` and `CHANGELOG.md`. `plans/`, `deferred/`, old prompt text and prior `prompt_results/` reports were not used as current truth.

## Run identity (declared, not executed)

No run was executed in this audit; the identity below is the declared scenario a runtime probe would use, recorded so any later probe is reproducible.

| Knob | Declared value | Note |
|---|---|---|
| Seed | `1` (repeat `2`, `3`) | declared |
| Ruleset | `realism_v1` | The prompt's `standard` label is historical: current source declares `RulesetId = 'realism_v1'` as the single selector (`src/farmbench/engine/state/advanced-systems-state.ts:18`) and `resolveRunConfig` always returns `rulesetId: 'realism_v1'` (`src/farmbench/engine/run-config.ts:233`). `realism_v1` is also the required observer for the upkeep-accrual Night pass. |
| Opening scenario | `buildStartingState` canonical opening (`src/farmbench/engine/scenario.ts:540`) | source-verified |
| Observability / detail | `full` / `herd` | The prompt default is `herd`; `resolveRunConfig` currently defaults livestock detail to `individual` (`src/farmbench/engine/run-config.ts:235`). No runtime difference matters for this static audit. |
| Perturbation | `baseline` | declared |
| Difficulty / stance | `standard` / `pragmatist` | declared |
| Horizon | 365 days; 730 days for deferred-upkeep debt, replacement lead time and year-boundary claims | declared |

## Evidence classes

- **source-verified** - read directly from `src/farmbench/**` in this session; symbol and line cited per claim.
- **committed-artifact** - `lat.md/`, `README.md`, `CHANGELOG.md`, catalog JSON in the repository.
- **runtime-probed** - none. Runtime was NOT re-probed: no probe was authorized, and no tests, lint, typecheck, `lat check`, full checks or live model providers were run.
- **historical** - prior `prompt_results/` reports only; used as leads for the "Resolved since prior audit" section, never as current truth.

## Overall verdict: Partially functional

The maintenance chain is real end to end. Wear is bounded and rewrites resale from a stable full-condition basis (`src/farmbench/engine/machinery.ts#applyMachineWear`, `#withRecomputedResale`); service clocks are persisted 100-hour/500-km intervals (`#MACHINE_SERVICE_INTERVAL_HOURS`, `#MACHINE_SERVICE_DISTANCE_KM`, `#machineServiceOverdue`) and an overdue machine is refused by the one capability gate (`src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`); breakdown rolls are bounded (`#breakdownHazard` cap 0.25, `#machineBreakdownProbability` cap 0.6) and pause the order through `src/farmbench/engine/machinery-system.ts#createMachinerySystem`; repair is priced once through `#machineRepairQuote` + `src/farmbench/engine/ledger.ts#repairLedgerOnceKey`; the shop consumes parts, bay hours and calendar downtime (`src/farmbench/engine/shop.ts#openRepairJob`, `#completeRepairJob`); capacity drops out-of-service, grounded and laid-up machines (`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`); paused orders cancel on one parity path (`src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder`); and the deferred-upkeep flat accrual is capped (`src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual`).

It is **not** fully functional. The deferred-upkeep **time-weighted** top-up (`src/farmbench/engine/upkeep.ts#postUpkeepTimeWeightedAccrual`) has no once-key, no tick marker and no annual cap, grows quadratically with days deferred, and is ~25x the published yearly cap per debt point per year at a constant load. Its deferral age is a day-of-year subtraction, so it silently resets at the year boundary (`#upkeepTimeWeightedDebtPoints`). Deferred debt never haircuts asset, NAV or collateral value - `#assetDebtHaircutPct` has no production caller - so the only live debt consequence is breakdown odds. `src/farmbench/engine/shop.ts#completeRepairJob` clears `outOfService`/`readyTick` unconditionally, so completing an old shop job erases a newer breakdown or fire downtime. The always-on observation upkeep summary reads fields that do not exist on `UpkeepItem`, so it always reports zero deferred items and zero debt. Replacement cover is quoted in shop alerts but cannot be booked: `#bookCustomHireReplacement` has no caller.

## Surface verdicts (scope matrix)

Each row carries the five required verdicts before it can be called complete: breakdown, capacity loss, paid recovery, replacement decision and debt persistence.

| Surface | Breakdown | Capacity loss | Paid recovery | Replacement decision | Debt persistence | Verdict |
|---|---|---|---|---|---|---|
| Wear and service (`machinery.ts#applyMachineWear`) | Condition/wear bounded | Via `DUE_SERVICE` at bind | `schedule_maintenance` / shop service | Readout only (`machineSaleQuoteCents`) | Hours/odometer/service clocks persist | PASS with F-09-08 |
| Breakdown and gating (`#breakdownHazard`) | Seeded, capped 0.6 | Order pauses, unit leaves slots | `repair_machine` | n/a | Condition/readyTick persist | PASS |
| Repair / parts (`#repairMachine`, `shop.ts`) | Parts delay on dealer path | Machine out until `readyTick` | Paid, once-keyed | n/a | Jobs/parts/downtime persist | PASS with F-09-05 |
| Tool reachability (`repairToolEntries`) | n/a | n/a | All registered and visible | Replacement cover **not bookable** | n/a | PARTIAL (F-09-15) |
| Deferred-upkeep accrual (`finance-upkeep.ts`) | Lifts breakdown odds | n/a | `complete_upkeep` | n/a | Rows persist; time-weighted clock resets | **FAIL on bound** (F-09-04, F-09-09) |
| Scheduler and capacity (`capacity.ts`) | n/a | Real slot loss for broken/grounded/laid-up | Repair restores | Buy/lease | n/a | PASS with phantom count (F-09-08) |
| Resume and carryover (`carry-over.ts`) | n/a | Held crew slot | Resume/cancel | n/a | Pause ages persist | PASS with F-09-16 |
| Replacement / value (`#machineSaleQuoteCents`) | n/a | n/a | Sale/auction/collateral | State-derived, no caller price | Debt never valued (F-09-06) | PARTIAL |
| Settlement (`scoring.ts#computeNav`) | n/a | NAV reflects condition | Repair cash once | Sale gain/loss | Upkeep time-weighted leg not durable | PARTIAL (F-09-04) |

## Technical-support result: Partially supported

The machinery/shop/scheduler/repair chain is complete, registered and gated: `repair_machine`, `schedule_maintenance`, `manage_shop`, `lay_up_machine`/`unlay_machine`/`draw_machine_from_layup`, `calibrate_equipment`, `refuel`, `sell_machine` and the auction trio are all in `TOOL_REGISTRY` and provider-visible, with no configuration-only helpers counted as recovery. Defects that keep this from "supported": `completeRepairJob` can clear a newer downtime owner (High), the observation upkeep block is miswired (Medium), capacity counts service-overdue machines as slots (Medium), and the resume-on-repair path skips `autoResumeDecision` gates (Low).

## Economic result: Partially supported

Wear, repair, service, sale, auction and collateral all price from persisted condition/history, and caller price/condition labels are discarded (`src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`). But the debt leg is unsound: the uncapped/unguarded time-weighted upkeep accrual (High) can dwarf the published cap and drive cash arbitrarily negative, the deferral clock resets across the year boundary (Medium), deferred debt is invisible to NAV and collateral (`#assetDebtHaircutPct` unused, Medium), the automatic Night lay-up posts storage cost without a cash check (Medium), `defer_upkeep` accepts caller-supplied debt points/hours/materials (Medium), tank-machine fuel is expensed twice (Medium), and the advertised replacement-cover recovery cannot be purchased (Medium).

## Highest-severity findings

1. **High** - uncapped, unguarded time-weighted upkeep accrual (`src/farmbench/engine/upkeep.ts#postUpkeepTimeWeightedAccrual`, called from `src/farmbench/engine/finance/obligations-night.ts#upkeepReserveNight`).
2. **High** - `src/farmbench/engine/shop.ts#completeRepairJob` clears a newer `outOfService`/`readyTick` owner.
3. **Medium** - deferred debt never haircuts NAV/collateral (`#assetDebtHaircutPct` has no caller).
4. **Medium** - observation upkeep summary always reports zero deferred/debt (`src/farmbench/engine/observe.ts`, `V6UpkeepRow` cast).
5. **Medium** - capacity counts service-overdue (and lease-expired) machines as dispatchable slots.

## Coverage caveats

- No runtime was probed, so dynamic claims (actual breakdown draws, actual cash trajectories, actual second-season outcomes) are source-derived projections, not observed results.
- `standard` is not a supported ruleset in current source; all claims are for `realism_v1`.
- The `lat.md` corpus still contains stale `standard`-ruleset prose (for example `lat.md/invariants.md` "forbid the standard ruleset from enabling zones or the grid" and `lat.md/machinery-labor.md` "`get_upkeep` returns only the reserve proxy in `standard`"), which was treated as committed-artifact drift, not current truth.
- Prior reports in this folder are historical leads only; their status is handled in `findings-and-fixes.md`.

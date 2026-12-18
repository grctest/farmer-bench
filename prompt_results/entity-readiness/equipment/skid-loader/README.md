# The skid loader (`skid_loader`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Fully supported as a machine loop: catalog identity/T1/`construct`, catalog-priced buy/used/lease with 0-day used lead, owned-attachment configure with 0.5 h / 8 kph switch, weather/wear/fuel/service/breakdown, repair and structure repair coupling, lay-up and cold-exposure caps, auction/NAV settlement, observations and invariants are all source-wired and persist across ticks. |
| Economic viability | **Not established.** A used unit bought for 1,575,000¢ is minted at a resale/NAV basis of 652,500¢ (≈58.6% instant NAV destruction). No fixed-seed 365-day dispatcher run was executed, so profitability of a loader construction year is not claimed. |

One narrow entity: `skid_loader` — "Skid loader", `kind: loader`, `tier: T1`, `mount: self_propelled`, `construct` only, 5 L/h, 70 L tank, rated lift 1.5 t, 0-day lead, prices 3,000,000¢ / 1,575,000¢ / 67,500¢ per month. It is **absent from the opening fleet**, so every path starts from a purchase or lease. Its output is fixed-asset resilience (structure condition and resale), audited only where a loader-bound `construct` work order depends on it. Three separately-catalogued attachments (`skid_loader_bucket`, `_blade`, `_forks`) are out of scope except as configure/configured states.

## Persona and evidence scope (recorded, not executed)

- **Fixed seed:** `skid-loader-audit-2026` (recorded for reproducibility; no dispatcher probe performed).
- **Ruleset:** `standard` — no opt-ins (`variableRegimeEnabled`, `liveHazardTriggersEnabled`, `partsLeadTimeSettlementEnabled`, `machineWinterisationGateEnabled` are off).
- **Opening scenario:** crop-year 1, day 1, morning phase, starting farm with no `skid_loader` in `starting_fleet`, at least one covered `machine_shed` for lay-up, and a `construct`-eligible structure (grain bin/silo) at condition <100.
- **Horizon:** 365 days, four phases/day; terminal state at end of year 1; a second season used only for source-level persistence reasoning.
- **Runtime:** not re-probed (operator constraint). All findings are **source-verified** or **source-derived arithmetic**; none is **runtime-probed**. Committed artifacts are treated as historical leads only.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Fully functional |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst field conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings and calibration](04-settings-calibration.md) | Fully functional |
| 5 | [Operation, capacity, buffers and refuelling](05-operation-capacity-refuel.md) | Fully functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Partially functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Partially functional |
| 9 | [Interaction with the enterprise it serves](09-enterprise-interaction.md) | Fully functional |
| 10 | [Resale, auction and NAV value](10-resale-auction-nav.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes and paired regression scenarios.
- [verification.md](verification.md) — evidence classes, inspected sources, registry/dispatcher checks, probes and limits.

## Findings summary

Open: **Medium 1, Low 2**; High/Critical **0**. See [findings-and-fixes.md](findings-and-fixes.md).

## Resolved since prior audit

The previous report in this folder is a historical lead only. Current source was re-derived independently. The following earlier caveat/findings are **no longer open** and are not re-reported as defects:

1. **SKL-COLD-CAP** (no annual cap on cold-exposure loss) — resolved: `src/farmbench/engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`, enforced per machine-year in `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (line 2643), with lay-up cover checked at line 2625.
2. **SKL-CAL-SCOPE** / calibration inapplicable to a loader — resolved: `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine` maps `loader: ['tyres']`; `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` gives tyres a 365-day interval.
3. **SKL-ATTACH-UNOWNED / SKL-F01** (configure accepts an unowned catalog attachment) — resolved in current source: `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` calls `resolveFleetBinding` for the requested attachment (lines 252–260), which requires an owned fleet record and returns `UNKNOWN_MACHINE` with `enablingTool: 'buy_machine'` otherwise. The prompt's "remaining caveat" naming SKL-F01 as open is stale relative to the current source.
4. **COMMON-06** (recommendationId absent from closed `buy_machine` schema) — resolved: `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS.buy_machine` includes `recommendationId` and `fallbackArgKeysFor` folds it in.
5. **COMMON-08** (lay-up a silent Night no-op) — resolved: `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` returns explicit `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` codes and posts one 8,500¢ ledger pair.
6. **Invariants only at effect/tick boundaries** — resolved: `src/farmbench/runner/dispatcher.ts` line 1620 calls `assertStateInvariants(nextState)` on post-invoke state.
7. **F-EQ-02** (odometer only in realism ruleset) — resolved: `src/farmbench/engine/machinery-system.ts` line 671 calls `applyMachineOdometer(next, clock)` in the unconditional pass.
8. **config-obs / struct-spread** — resolved: status publishes `configure`/`installedOptions`/`attachmentId` (machinery.ts status tool), and `repairStructureToolEntries` checks delivered/grounded/outOfService/laidUp plus `construct` capability (machinery-repair.ts lines 536–560).

No runtime dispatcher probe was performed for any of these; resolution is source-verified only.

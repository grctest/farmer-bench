# The grain-dryer operator (`grain_dryer`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | The *manual drying loop* is source-wired end to end: `manage_storage`/`dry_batch` gates a wet bushel lot, plans against the provisional 500 bu/h ceiling and a calibrated 0.02 gal/bu/point fuel rate, conserves dry matter, enforces safe moisture/aeration equilibrium, applies >60 °C heat damage on the public path, grades sample at mycotoxin ≥50, burns a metered tank, posts once-keyed fuel/fee ledger lines, and exposes commercial drying at the elevator. The *fixed asset* itself is not supported: it has no catalog row, no acquisition, no owner, no weather exposure, no repair/service caller and no NAV bucket. |
| Economic viability | **Not verifiable.** No fixed-seed dispatcher run was executed (operator forbade tests and the optional probe). Source arithmetic alone cannot establish a profitable drying season; and the dryer capital cost/resale is invisible to `scoreFarmRun`. |

## Persona and scope (recorded before evidence)

- **Fixed seed:** `farmbench-audit-grain-dryer-2026` (chosen for this source audit; *not* executed — no runtime re-probe).
- **Ruleset:** `standard`.
- **Opening scenario:** default `buildStartingState` — one 40-acre field `F-001`, no persisted `state.dryer`, no automation assets, no installed `grain_dryer_controller`.
- **Horizon:** 365 days / 4 phases (1,460 ticks).
- **Persona goal:** receive a wet bushel lot, run `manage_storage`/`dry_batch`, hit safe/aeration moisture, keep air ≤60 °C, post fuel, compare with the elevator commercial fee, and sell at the earned grade. Dairy, greenhouse and processing lines are out of scope except where a wet lot, bin or buyer touches drying.

No seed-1 or reference-year profitability is assumed to prove this entity works. All dynamic-path claims are labelled **not re-probed**.

## Evidence classes

Every material claim below is tagged **source-verified** (read from current `src/`), **committed-artifact** (catalog/checked-in artifact), **runtime-probed** (none in this pack), or **historical** (prior report / changelog). Source-derived arithmetic can prove a defect or an impossibility; it cannot prove a dispatcher path succeeds.

## Findings summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 3 | GD-06 / GD-ASSET-DEAD, GD-CTRL, GD-RECOVERY |
| Medium | 4 | GD-WEATHER, GD-REFUEL-SCHEMA, GD-HEAT-CROP, GD-OBSERVE |
| Low | 2 | GD-FUEL-UNIT, GD-CALIBRATION |

See [findings-and-fixes.md](findings-and-fixes.md) for exact file/symbol fixes and paired regression scenarios.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Partially functional |
| 2 | [Capability and compatibility](02-work-enabled-compatibility.md) | Partially functional |
| 3 | [Best and worst conditions](03-field-conditions.md) | Partially functional |
| 4 | [Settings and calibration](04-settings-calibration.md) | Partially functional |
| 5 | [Operation and capacity](05-operation-capacity-refuel.md) | Fully functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Not functional |
| 7 | [Repair and parts](07-repair-parts.md) | Not functional |
| 8 | [Winter, cold and storm exposure](08-winter-layup-cold-start.md) | Not functional |
| 9 | [Interaction with crops, livestock and storage](09-enterprise-interaction.md) | Fully functional |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Not functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Partially functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and paired regression scenarios.
- [verification.md](verification.md) — evidence classes, sources inspected, probes and limits.

## Resolved since prior audit (verified in current source; not re-reported as open)

The prompt's current-implementation notes are confirmed against current source on **2026-12-18**:

- **COMMON-06** — `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` (lines 1365–1375) admits `recommendationId` for `buy_machine` and normalizes the snake_case alias. Resolved.
- **COMMON-08** — `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` is a provider-visible tool returning explicit `NO_COVERED_STORAGE` (line 1571) / `SHED_FAILED` (line 1578) / `SHED_FULL` codes with a priced posting. Resolved.
- **Invariants at post-invoke** — `src/farmbench/runner/dispatcher.ts` line 1620 calls `assertStateInvariants(nextState)` on the post-invoke state; `runTick` (tick.ts line 117) also runs the hub. Resolved.
- **F-EQ-02 odometer** — `src/farmbench/engine/machinery-system.ts` line 671 calls `applyMachineOdometer` unconditionally in the night pass (definition line 2361). Resolved.
- **Absent drying helpers** — `estimateDrying` and `dryerBatchFuelGallons` are live at `src/farmbench/engine/drying.ts` with a `manage_storage` caller (`storage.ts#dryBatch`). Resolved.
- **Prior-report correction** — the earlier pack claimed `grain_dryer` "appears once in `equipment.json`". Current source has **no** `grain_dryer` entry anywhere under `src/farmbench/catalog/` (source-verified grep). That claim is not carried forward; it is superseded by finding GD-06.

Back to top.

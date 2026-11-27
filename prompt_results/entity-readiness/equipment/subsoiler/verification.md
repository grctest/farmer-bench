# Verification record — subsoiler audit

## Authorization and conduct

- Worked only inside `/workspace/farmer-bench/entity-readiness/equipment/subsoiler/`. No sibling folder, source, test, catalog, config or `lat.md/` file was modified.
- Did **not** run `bun test`, the full `check` chain, live providers, or any dispatcher probe. Runtime behavior is **not re-probed**.
- Design intent read from all non-test `lat.md/*.md` relevant to the loop plus root `README.md`/`CHANGELOG.md`; current status taken from `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`. `plans/`, `deferred/` and prior audit folders were not used to establish status.
- Findings were formed **source-first** from current `src/` before any prior-report comparison; no prior subsoiler audit was consulted.

## Analysis frame

| Parameter | Value | Basis |
|---|---|---|
| Seed | 1 (declared, not probed) | §2 persona frame; no authorized probe |
| Ruleset | `standard` | `engine/run-config.ts#parseRulesetId`; `lat.md/architecture.md` comparability |
| Opening | `standard` canonical | `engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID:23` |
| Horizon | 365 days / 1460 ticks | `core/calendar.ts#DAYS_PER_CROP_YEAR:12`, `#TICKS_PER_CROP_YEAR:30`; `season/manager.ts#SEASON_HORIZON_DAYS:8` |
| Evidence classes used | source-verified, committed-artifact, historical | none runtime-probed |

## Evidence-class register (material claims)

| Claim class | Examples | Label |
|---|---|---|
| Catalog identity/prices/lead/used condition | `catalog/data/equipment.json:355-381`, `catalog/equipment.ts#parseEquipmentCatalog:164` | source-verified |
| Acquisition cash single-post + 7-day delivery | `tools/registry/machinery.ts:463-483`, `equipment-acquisition.ts#buyMachine:17`, `machinery.ts#machineDelivered:390` | source-verified |
| 150 hp check + attach switch | `machinery.ts#checkMachineConfigure:463`, `#ATTACH_SWITCH_HOURS:431` | source-verified |
| Scheduler gates/bypass | `machine-capability.ts#machineCapabilityVerdict:68`, `scheduler/index.ts:748-753`, `registry-work-orders.ts:1517` | source-verified |
| Trafficability/weather wear/fuel price | `scheduler/index.ts:549-562`, `machinery.ts#weatherWearMultiplier:95`, `fuel-pricing.ts:4-41` | source-verified |
| No till depth/spacing seam | `work-orders.ts#WorkOrderEffectData:86`, `crop-operations.ts#machinePhysicsForOrder:96`, `#applyFieldOperationCompletion:1091` | source-verified |
| Capacity caller-controlled | `registry-work-orders.ts:316`, `physics.ts#planOperation:33` | source-verified |
| Phantom refuel tank | `machinery-logistics.ts#catalogFuelCapacity:506`, `#refuel:240`, `machinery.ts#defaultFuelCapacityL:953` | source-verified |
| Wear/service/breakdown | `machinery.ts:175-221`, `machinery-system.ts:218, 1139` | source-verified |
| Repair quote/downtime/ledger | `machinery.ts:540-597`, `machinery-repair.ts:84-269` | source-verified |
| Lay-up/cold exposure | `machinery-system.ts:990-1135`, `machinery.ts:998-1028` | source-verified |
| Crop/NAV consequence of compaction | `crop-completion.ts:921`, `scoring.ts:347,461` | source-verified |
| Auction/settlement math | `machinery.ts:1107-1318`, `machinery-auction.ts:179-314` | source-verified |
| Invariants/persistence/settlement | `tick.ts#runTick:80`, `ledger.ts#postLedgerEntry:132`, `state/invariants.ts:462-905` | source-verified |
| Published whole-farm seed-3 profit | `README.md:3-5`, `CHANGELOG.md:5` | committed-artifact (dated; not entity-specific, not re-probed) |

No material claim in this audit is labelled `runtime-probed`.

## Gate coverage summary (7 gates across 12 stages)

| Gate | Stages fully passing | Stages partial/failing | Dominant cause |
|---|---|---|---|
| Exposed | 1,3,6,7,9,10,11,12 | 2,4,5 | Attachment/depth/capacity args not truly honored |
| Reachable | 1,3,5,6,7,9,10,11,12 | 2,4 | SUB-03/04, no depth field |
| Executed | 1,3,5,6,7,9,10,11,12 | 2,4 | Bypass and missing completion seam |
| Effective | 3,7,10,11 | 1,2,4,5,6,8,9,12 | SUB-02/05/06/07/09/11 |
| Observable+recoverable | 1,2,3,5,6,7,9,10 | 4,8,11 | SUB-02, SUB-14 |
| Settled+durable | 1-12 (structurally) | — | Ledger/invariants/NAV hold in source |
| Repeatable+economical | 11 | 1,2,3,4,5,6,8,9,10,12 | SUB-01/02/05/06/07 + no authorized run |

A helper, constant, state field or notice without a live caller was not counted as a loop: `EQUIPMENT_OPERATIONS` has a live catalog validator (`catalog/equipment.ts#assertOperationCoverage:245`); `CALIBRATION_KINDS` has live consumers but no tillage/depth kind (stage 4); `leaseExpiry*` fields have no writer/reader (SUB-06); `MACHINE_LAY_UP_NOTICE` is emitted but has no enabling-tool mapping (SUB-14).

## Final verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional** — the implement is a catalog-backed asset with real cash, wear, repair, auction and generic compaction effects, but the deep-tillage-specific control/compat/cold seams are absent or bypassable (SUB-01–SUB-07).
- **Economic viability: Not verifiable** — source-only, caller-controlled capacity, no authorized fixed-seed run; whole-farm reference profit is committed-artifact evidence only.
- **Finding counts:** Critical 0, High 7, Medium 5, Low 2.

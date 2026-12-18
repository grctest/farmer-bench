# Verification — `grain_truck_25t` entity readiness audit

## Declared probe frame (recorded, not executed)

| Field | Value |
|---|---|
| Seed | `grain-truck-25t-audit-2026` (declared only) |
| Ruleset | `standard` (default) |
| Opening scenario | default opening farm / `starting_fleet` row `grain_truck_25t` |
| Horizon | 365 days, four phases per day |
| Runtime probe | **None.** No dispatcher call, no fixed-seed 365-day run. |

The frame is recorded so any future re-run is comparable. Because no call was made, no claim in this pack is `runtime-probed`.

## What was verified

Every material claim is labelled one of: **source-verified** (read from current `src/`), **committed-artifact** (checked-in catalog row or reference artifact), **runtime-probed** (an executed run — none here), or **historical** (earlier audit or `lat.md` statement used only as a lead).

This is a source-only audit. No `bun test`, no full check chain, no live model provider and no dispatcher probe were run. Source inspection proves registration, wiring and arithmetic; it cannot prove that a seeded dispatcher path succeeds or that a season is profitable.

## Design corpus read (intent)

Non-test Markdown directly under `lat.md/` was surveyed, with focused reads of `machinery-labor.md` (wear, fuel/logistics, acquisition/auctions, contractor capacity, shop/parts, cross-cutting behavior), `crop-operations.md` (hauling and storage), `marketing-channels.md` (elevator/freight), `compliance-trade.md`, `weather.md`, `land-water.md`, `finance.md`, `finance-night.md`, `scoring.md`, `catalog-domains.md`, `catalog.md`, `catalog-loaders.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `core-primitives.md`, `state-model.md`, `invariants.md`, `tools.md`, `simulation.md`, plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded; `plans/` and `deferred/` were not used to establish status.

A stale intent statement was found: `lat.md/scoring.md` says the opening fleet's recorded resale is un-haircut versus its sale quote. Current `src/farmbench/engine/scenario.ts#586-640` recomputes opening resale through `withRecomputedResale`, so the source resolves the split the doc still describes (finding TR-SCORING-DOC).

## Source inspected (pack-specific, current)

- `src/farmbench/catalog/data/equipment.json` (`grain_truck_25t` row 250; `starting_fleet` row 1039)
- `src/farmbench/catalog/equipment.ts` (`parseEquipmentCatalog`, `EQUIPMENT_OPERATIONS`, `validateMachine`)
- `src/farmbench/catalog/grain-handling.ts` (`loadGrainHandlingCatalog`) and `catalog/data/grain-handling.json`
- `src/farmbench/engine/machinery.ts` (wear, cold, fuel, service, breakdown, configure, repair, resale, auction, odometer)
- `src/farmbench/engine/machinery-system.ts` (Night passes, road-haul burn, lay-up, cold exposure)
- `src/farmbench/engine/equipment-acquisition.ts` (`buyMachine`, `sellMachine`, `leaseMachineCostCents`)
- `src/farmbench/engine/calibration.ts` (`CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS`)
- `src/farmbench/engine/crop-quality.ts` (`publishedTestWeightBandForCrop`)
- `src/farmbench/engine/crop-haul.ts` (`haulLoadGate`, `applyHaulWorkOrder`, `recordedHaulDistanceKmBasis`)
- `src/farmbench/engine/task-assignments.ts` (`FARM_CDL_EXEMPT_MILES`, `haulDistanceKmForDest`, `cdlGateForHaul`)
- `src/farmbench/engine/calibrated-livestock.ts` (`CALIBRATED_MACHINERY`, `axleLimitLb`)
- `src/farmbench/engine/scheduler/index.ts` (`haulComplianceVerdict`), `scheduler/capacity.ts`, `scheduler/work-orders.ts`
- `src/farmbench/engine/transaction-friction.ts` (`appraisalResaleCents`)
- `src/farmbench/engine/fuel-pricing.ts`, `storage-logistics.ts`, `drying.ts`, `scoring.ts`, `observe.ts`, `observe-views.ts`, `tick.ts`, `ledger.ts`, `state/invariants.ts`, `scenario.ts`
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-configure.ts`, `machinery-repair.ts`, `machinery-auction.ts`, `logistics.ts`, `registry-work-order-activation.ts`, `machinery/hire-contractor.ts`
- `src/farmbench/tools/registry.ts`, `input-schema-fallbacks.ts`, `registry-types.ts`
- `src/farmbench/runner/dispatcher.ts`, `runner/tool-validation.ts`

## Registration cross-check

Each truck-facing tool name was located in exactly one registry source file: `get_machinery_status`, `buy_machine`, `lease_machine`, `sell_machine`, `refuel`, `calibrate_equipment`, `configure_machine`, `repair_machine`, `schedule_maintenance`, `lay_up_machine`, `unlay_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`, `haul_load`, `unload_grain`, `hire_contractor`. `TOOL_BY_NAME` construction throws on duplicates (`registry.ts#907-917`); `providerVisibleTools` and `exportToolSchemas` share `isAgentAdmitted`.

## Probes

None. No fixed-seed dispatcher probe was authorized; the optional probe was skipped. Runtime behavior was **not re-probed**. Committed artifacts (catalog rows) are dated evidence, not proof of current behavior; current behavior here comes from source reads only.

## Limits

- Source-derived arithmetic can prove a mispricing or an unreachable failure path; it cannot prove that a dispatcher path succeeds.
- Economic conclusions are arithmetic on published catalog/engine constants (e.g., 165,000c opening NAV, 870,000c used NAV, 6.3 L one-way per 18 km load), not a profitable seed.
- The prior report in this folder was used only as a historical lead; its open findings were re-derived from current source before being carried, changed or resolved.

## Evidence-class counts

| Class | Used for |
|---|---|
| source-verified | all handler/registration/gate/Night/ledger/NAV claims |
| committed-artifact | catalog row values, starting-fleet anchor, receiving bands |
| runtime-probed | nothing |
| historical | prior report IDs, `lat.md` intent (including the stale scoring statement) |

Back to the [pack index](README.md).

# Verification — The combine (used class 7) (`combine_class7`)

## Evidence classes

Every material claim in this pack is labelled: **source-verified** (read from current `src/`), **committed-artifact** (a checked-in catalog row), **runtime-probed** (executed run), or **historical** (an earlier audit/prompt note). This pack is a **source-only audit**: no `bun test`, no full check chain, no live model provider, and **no fixed-seed dispatcher probe** (not authorized). Runtime behavior is **not re-probed**; no seeded path is claimed to succeed.

## Design intent inspected (docs first)

Non-test Markdown under `lat.md/` was surveyed with focus on: `machinery-labor.md` (fleet, tier, wear, service, acquisition/auctions, fuel/logistics, shop/parts, calibration coverage), `catalog-domains.md`, `catalog.md`, `catalog-loaders.md`, `crop-operations.md` and `crops.md#Yield and harvest` (headers, loss, hauling/storage), `weather.md`, `land-water.md`, `finance.md`, `finance-night.md`, `scoring.md` (NAV machinery bucket and the recorded machinery-NAV/as-of-quote split), `core-primitives.md`, `state-model.md`, `invariants.md`, `tools.md`, `simulation.md#Tick ordering`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `api-barrels.md`, `runner-internals.md`, plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish status.

## Source inspected (re-derived reality)

Catalog / registration:
- `src/farmbench/catalog/data/equipment.json` — `combine_class7` row and `starting_fleet` row.
- `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog/#validateMachine/#EQUIPMENT_OPERATIONS`.
- `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog`.
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY/#TOOL_BY_NAME/#providerVisibleTools/#availableToolsForState/#exportToolSchemas`; `tools/registry/machinery.ts#machineryToolEntries` and the `machinery-configure`, `machinery-logistics`, `machinery-repair`, `machinery-auction` and `machinery/hire-contractor` sub-registries; `tools/input-schema-fallbacks.ts`, `tools/tool-codes.ts`, `tools/registry-types.ts`.

Engine / handlers:
- `src/farmbench/engine/machinery.ts` (wear, weather multiplier, fuel, grounding, service, breakdown, repair, resale/appraisal, auction, combine windows/loss, cold, diesel quote).
- `src/farmbench/engine/machinery-system.ts` (per-tick pass, `applyCombineLoss`, `applyCalibrationConsequences`, `applyMachineOdometer`, `applyMachineLayUp`, `applyMachineColdExposure` with annual cap).
- `src/farmbench/engine/calibration.ts`, `equipment-acquisition.ts`, `transaction-friction.ts`, `scenario.ts`, `harvest.ts`, `crop-completion-harvest.ts`, `drying.ts`, `storage-logistics.ts`, `fuel-pricing.ts`, `lender.ts`, `observe.ts`, `observe-alerts.ts`, `tick.ts`, `systems.ts`, `ledger.ts`, `scoring.ts`, `state/invariants.ts` / `invariants-extra.ts`.
- `src/farmbench/runner/dispatcher.ts#invokeToolCore/#invokeTool`, `runner/tool-validation.ts#validateToolArgs`.

## Probes

None. No runtime probe was authorized; all dynamic paths are marked not re-probed. Source inspection proves registration, wiring, handler mutation and arithmetic; it cannot prove that a seeded dispatcher path succeeds.

## Limits

- Economic conclusions are arithmetic on published catalog rows and engine constants, not a profitable seed.
- "Best/worst" conditions are reachability arguments from state-derived gates and bounds, not executed scenarios.
- Prior reports in the target folder were treated as historical leads only; every finding was re-derived from current source. The prompt's "Remaining caveat" note about the cold-exposure cap was found stale relative to current source and is reported as resolved.

## Evidence-class usage in this pack

| Class | Used for |
|---|---|
| source-verified | registry/handler/wiring/constants/gates/arithmetic in all 12 stage docs |
| committed-artifact | catalog rows in `equipment.json` as checked-in data |
| runtime-probed | nothing |
| historical | prior report IDs and the prompt's post-remediation notes |

Back to the [index](README.md).

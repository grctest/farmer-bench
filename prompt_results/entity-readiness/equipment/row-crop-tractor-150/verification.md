# Verification - The row-crop tractor (150 hp) (row_crop_tractor_150)

## What was verified

Every claim in this pack carries one evidence class: **source-verified** (read from current `src/`), **committed-artifact** (a checked-in catalog row or artifact), **runtime-probed** (an executed dispatcher run), or **historical** (an earlier audit/changelog statement used only as a lead). Region decisions were made source-first; no prior report was treated as proof of current status.

This pack is a **source-only audit**: no `bun test`, no check chain and no live model provider were run. The optional fixed-seed public-dispatcher probe was **not authorized and not performed**; runtime behavior was **not re-probed**. No fixed-seed 365-day tractor-year was executed, so no runtime success or profitability is claimed. A source-derived arithmetic impossibility (the used NAV shortfall) is reported, but no dispatcher path is asserted to succeed.

Seed/ruleset/scenario/horizon: none fixed for this audit because no runtime evidence was used. Static arithmetic uses catalog rows and engine constants only (commit-time truth).

## Source and corpus inspected

Design docs read (non-test Markdown directly under `lat.md/`, plus root `README.md` and `CHANGELOG.md`): machinery-labor, catalog-domains, catalog, catalog-loaders, simulation, scheduler, tool-catalog, tool-domains, tool-plumbing, tools, finance, finance-night, scoring, weather, land-water, invariants, core-primitives, state-model, crop-operations, and the tool/engine map pages (tool-catalog/tool-plumbing/tools). `plans/` and `deferred/` were not used to establish current status.

Pack-specific source inspected (all source-verified):

- `src/farmbench/catalog/data/equipment.json` - `row_crop_tractor_150` row, 150-hp implements, `starting_fleet` entry.
- `src/farmbench/catalog/data/products/fuel.json` - diesel base 120¢/L.
- `src/farmbench/catalog/equipment.ts` - `parseEquipmentCatalog`, `validateMachine`, `EQUIPMENT_OPERATIONS`.
- `src/farmbench/engine/machinery.ts` - wear/weather/fuel/service/breakdown/grounding/cold/configure/repair/auction/diesel authorities and constants.
- `src/farmbench/engine/machinery-system.ts` - Night pass, lay-up, cold exposure, odometer, scheduled maintenance, delivery notices.
- `src/farmbench/engine/equipment-acquisition.ts` - `buyMachine`, `machineTierAllowedFor`, `sellMachine`, `leaseMachineCostCents`.
- `src/farmbench/engine/calibration.ts`, `src/farmbench/engine/crop-completion.ts` - calibration clock and persisted planter consequence.
- `src/farmbench/engine/scheduler/machine-capability.ts`, `capacity.ts`, `storage-logistics.ts` - binding/capacity gates.
- `src/farmbench/engine/fuel-pricing.ts`, `transaction-friction.ts`, `scoring.ts` - fuel tiers, appraisal math, NAV buckets.
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `machinery-auction.ts`, `machinery-configure.ts`, `machinery/hire-contractor.ts`, `registry.ts` - tool entries and registration.
- `src/farmbench/runner/dispatcher.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/ledger.ts` - invoke/invariant/tick/observation/ledger path.
- `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/state/types.ts`, `src/farmbench/engine/scenario.ts` - tier qualification seam and opening state.

## Probes

None. No fixed-seed dispatcher probe was authorized; all dynamic paths are marked **not re-probed**. Static evidence proves registration, wiring and arithmetic but cannot prove a seeded dispatcher path succeeds.

## Resolved-since-prior-audit checks

The current-source checks for COMMON-06, COMMON-08, post-invoke invariants, F-EQ-02, caller-price/double-NAV/unwired-lay-up/missing-auction-fee, RT1-02 and RT1-03/RT1-CAL-SCOPE are recorded in `findings-and-fixes.md`. In particular, the annual cold-exposure cap (`MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`) is present and applied in current source even though the prompt note still lists RT1-03 as open; the source was treated as authoritative.

## Limits

- Source inspection proves registration, wiring, constants and arithmetic; it cannot prove a dispatcher path succeeds or that a 365-day run reaches terminal state without harness faults.
- Economic conclusions are arithmetic on published catalog/engine constants, not a profitable seed. The used-NAV shortfall (1,522,500¢ basis on a 3,675,000¢ price) is a source-derived valuation gap, not an executed trade.
- Prior reports in this folder were read as historical leads only; no finding was carried forward without re-derivation from current source.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, handlers, engine mutations, constants, gates, arithmetic |
| committed-artifact | `equipment.json` row and starting fleet, `fuel.json` diesel base |
| runtime-probed | nothing in this pack |
| historical | prior RT1/COMMON IDs cited by the prompt notes and earlier report |

Back to the [pack index](README.md).

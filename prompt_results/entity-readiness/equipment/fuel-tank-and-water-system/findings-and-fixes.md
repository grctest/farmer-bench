# Findings and fixes - Fuel tank / water system

1 High, 3 Medium, 1 Low. No Critical. Source-verified unless noted.

## FS-01 (High) - Yard fuel capacity/condition come from constants, not the persisted tank

- Where: `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L` 1455; `src/farmbench/tools/registry/machinery-logistics.ts` 1040-1055 (`TANK_CAPACITY`), 1288-1360 (`scheduleFuelDelivery`); `src/farmbench/engine/machinery-system.ts#deliverDueFuel` 1142-1210.
- Why: the gate uses the constant and never reads `state.structures.fuel_tank` (existence, condition, capacity). After the emptied tank is sold, `refuel` still schedules a delivery, and `deliverDueFuel` appends a diesel lot with `storageStructureId: 'fuel_tank'`, which `assertStorageAssignments` (`state/invariants.ts` 748-835) rejects as a missing storage - a harness-level failure. A zero-condition tank works like new.
- Fix: resolve the tank structure in both paths; refuse with a specific code + enabling tool when absent/failed; cap at its persisted capacity.
- Positive regression: after tank sale, `refuel` refuses before scheduling anything.
- Negative regression: a sound tank accepts up to 2,000 L and refuses 2,001.

## FS-02 (Medium) - Water-system failure threshold disagrees with the shared structure threshold

- Where: `src/farmbench/engine/water-operations.ts#waterSystemStatus` 272-320 (`condition <= 0`); `src/farmbench/engine/infrastructure-assets.ts#structureProvidesService` 1182-1186; `STRUCTURE_FAILED_CONDITION_PCT` 20 (`infrastructure-service.ts` 33).
- Why: a water system at condition 1-20 is failed for every other consumer but still supplies stock water, so livestock do not refuse until condition hits exactly zero.
- Fix: use `structureProvidesService` or scale supply by `condition/100`.
- Positive regression: condition 10 yields zero supply and a refusal.
- Negative regression: condition 50 supplies normally.

## FS-03 (Medium) - Opening NAV anchors exceed the cash realisation

- Where: `src/farmbench/engine/scenario.ts` 145-160; `src/farmbench/engine/scoring.ts#structureNavBasisCents` 454-461 and `#structureWriteDownCents` 463-483; `src/farmbench/tools/registry/structures.ts#structureSaleGrossCents` 161-168.
- Why: no full-condition basis is stamped, so NAV carries 300,000c/500,000c while a same-day sale nets 276,000c/470,000c; after storm damage without a stamp, NAV stays at the anchor.
- Fix: stamp the basis at opening or price NAV from the condition-scaled disposal basis.
- Positive regression: opening NAV equals the net sale quote.
- Negative regression: a storm-damaged tank values below a sound one in both views.

## FS-04 (Medium) - The utilities cannot be rebuilt

- Where: `src/farmbench/tools/registry/structures.ts#build_structure` 345+ (`STRUCTURE_BUILD_SPECS`); `src/farmbench/tools/registry/infrastructure.ts#register_infrastructure_asset` 136+.
- Why: no tool creates a `fuel_tank` or `water_system` structure; they only exist at opening, so a sale is irreversible.
- Fix: add both kinds to the build specs (same cash/owner-hour debit) or refuse their sale with a rebuild-capable enabling tool.
- Positive regression: after selling the emptied tank, a build restores it and deliveries work.
- Negative regression: a duplicate build is refused while the structure exists.

## FS-05 (Low) - The published diesel quote omits fee and tier

- Where: `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` 1492-1523 vs `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` 43-56.
- Why: the quote returns only base/shock/macro; the 15c/L fee and 2%/5% tiers are applied later, so the agent cannot see the delivered price from the quote.
- Fix: publish a composed delivered cents/L alongside the base.
- Positive regression: a 1,000 L order reports 135c/L before the 5% discount.
- Negative regression: a 100 L order reports no discount.

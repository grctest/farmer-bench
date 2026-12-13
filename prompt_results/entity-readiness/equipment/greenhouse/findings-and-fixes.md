# Findings and fixes - Greenhouse

5 Medium, 1 Low. No High or Critical. Source-verified unless noted.

## G2-02 (Medium) - Status disease factor differs from settlement

- Where: `src/farmbench/tools/registry/greenhouse.ts` 238-250 (`greenhouseDiseaseFactorForDay`) vs `src/farmbench/engine/greenhouse-climate.ts#greenhouseSettlementDiseaseFactor` 265-290, consumed at `src/farmbench/engine/agronomy.ts` 1694-1701.
- Why: settlement adds a heating-load x degree-hour term (up to +0.25) that the status readout omits, largest on cold heat-mode nights.
- Fix: publish the settlement factor (or both, labelled) in status.
- Positive regression: a cold heating night shows one factor in status and settlement.
- Negative regression: a mild vented night shows both equal to the humidity factor.

## G2-03 (Medium) - No water use, irrigation, lighting or CO2 control

- Where: `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` actions; `src/farmbench/engine/greenhouse-climate.ts` (energy only).
- Why: the prompt/persona require irrigation and lighting, and water debited through `waterSystemStatus`; the implementation posts only energy.
- Fix: add irrigation/lighting/CO2 settings that read the persisted water system and post their costs.
- Positive regression: a frozen water supply refuses irrigation with a specific code.
- Negative regression: a climate-only action still costs only energy.

## G2-04 (Medium) - Disable leaves the structure asset in NAV

- Where: `src/farmbench/engine/protected-cultivation.ts#clearProtectedStructureSeams` 170-205; called by `#disableGreenhouseClimate` (`greenhouse-climate.ts` 147-165).
- Why: it removes the field cover, climate and protected record but not the matching `state.structures` entry, so a disabled greenhouse still counts in NAV and can be sold without a seam.
- Fix: remove the structure entry in disable (or refuse disable and direct to `sell_structure`).
- Positive regression: disable removes the asset from NAV and status.
- Negative regression: re-enable creates exactly one structure.

## G2-05 (Medium) - Protected-structure NAV anchor exceeds the cash realisation

- Where: `src/farmbench/engine/protected-cultivation.ts` 270-282 (no full basis); `src/farmbench/engine/scoring.ts#structureNavBasisCents` 454-461; `src/farmbench/tools/registry/structures.ts#structureSaleGrossCents` 161-168.
- Why: NAV carries the build cost while a sale nets it minus 3% + 15,000c; storm damage does not lower NAV until a condition write stamps a basis.
- Fix: stamp the full-condition basis at build or price NAV from the disposal basis.
- Positive regression: NAV equals the net sale quote.
- Negative regression: storm damage lowers both NAV and sale.

## G2-06 (Medium) - A heater fault does not freeze the crop

- Where: `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` 390-497 (faulted inside = outside + 3); `src/farmbench/engine/protected-cultivation.ts#frostBufferC`.
- Why: a failed heater raises humidity/disease but the protected frost buffer still protects the crop; the prompt requires heat failure to be able to freeze a crop.
- Fix: when heat mode is faulted and inside falls below the crop's frost threshold, apply the frost/quality consequence and publish a freeze alert.
- Positive regression: a -10 C night with a heater fault damages a tender transplant.
- Negative regression: a serviced heater keeps the crop.

## G2-07 (Low) - Scouting and releases consume no owner hours or work order

- Where: `src/farmbench/tools/registry/greenhouse.ts` scout/beneficials cases; `src/farmbench/engine/greenhouse-climate.ts#scoutGreenhouse` 527-570.
- Why: cash-only actions; the scheduler and owner-hours budget are never touched.
- Fix: charge bounded owner hours or bind a chore work order.
- Positive regression: a scout consumes hours from the daily budget.
- Negative regression: a status read consumes none.

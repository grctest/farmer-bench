# Stage 4 — Conversion

Question: does sunlight actually change energy output, or is conversion flat?

## What works

- **source-verified** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`
  (lines 683–845) is a real mutation: it refuses a cropped or already-converted field, caps sites at
  `MAX_ENERGY_SITES` (20), charges `acres × capitalCentsPerAcre` through the ledger, books the 10%
  decommission liability once behind a `decommission-book:` key, creates an `EnergySite` with
  `capacityKw`/`performanceRatio` (lines 731–745), writes the field `energyUse` seam (785–793) and adds a
  NAV-bearing structure (800–810).
- **source-verified** replay protection is ledger-keyed: a prior `energy-capital:` or decommission
  once key refuses a second conversion (lines 746–756), so a retried tool call cannot mint a free site.
- **source-verified** `energyKwhForDay(solarMj, capacityKw, performanceRatio)` is the radiation → kWh
  bridge (lines 108–117), and `energyCapacityFactor(condition)` derates by structure condition
  (120–123). Radiation enters later at settlement, not at conversion.
- **source-verified** `acres` is accepted by the hand-written tool schema
  (`src/farmbench/tools/registry/diversification.ts:199-227`) and by `energyConversionQuote`
  (lines 165–204), which caps at field acres and quotes capital/revenue/affordability.

## Gaps

- Conversion itself is radiation-independent: capital and annual revenue are flat per acre, and the
  site's `annualRevenueCents` never changes with actual solar. Only the separate settlement call prices
  radiation. That is documented, but it means the site has no expected-yield field at conversion.
- **Staged conversion is a dead end** (N2): a partial `acres` conversion charges only for those acres
  but sets `energyUse` on the whole field (`agronomy.ts:1328-1338` skips it entirely), and a second
  conversion is refused with `ALREADY_CONVERTED`. There is no extend tool.
- The structure is written at 60% resale with no full-condition basis (lines 800–810), and
  `applyStructureConditionWrite` (`machinery.ts:540-552`) then stamps that 60% as the permanent basis on
  the first wear/repair write. A new site is an immediate 40% NAV write-off (N1).
- `ENERGY_ECONOMICS` is marked "provisional" in its own doc comment with no calibration band and no
  `PROVISIONAL_REGISTER` row (F5).

## Fix

- `convertFieldToEnergy`: persist the converted acres on the field seam and either allow a later stage
  to extend the same site or refuse partial `acres` until an extend path exists.
- Stamp a holding basis separate from the 60% sale quote (or otherwise recalibrate) so a brand-new site
  is not marked at 60% of cost (N1).
- Register both technologies (capital, annual revenue, capacity kW/acre, performance ratio) in
  `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` so coverage assertions can see them.

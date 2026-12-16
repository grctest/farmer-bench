# Stage 4 — Conversion

Question: does sunlight actually change energy output, or is conversion flat?

## What works

- **source-verified** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`
  is a real mutation: it refuses a cropped or already-converted field, caps sites at
  `MAX_ENERGY_SITES`, charges `acres × capitalCentsPerAcre` through the ledger, books a
  decommission liability once behind a `decommission-book:` key, creates an `EnergySite`
  with `capacityKw`/`performanceRatio`, writes the field `energyUse` seam (so agronomy stops
  cropping it) and adds a NAV-bearing structure.
- **source-verified** replay protection is ledger-keyed: a prior `energy-capital:` once key
  refuses a second conversion, so a retried tool call cannot mint a free site.
- **source-verified** `energyKwhForDay(solarMj, capacityKw, performanceRatio)` is the
  radiation → kWh bridge, and `energyCapacityFactor(condition)` derates by structure
  condition.

## Gaps

- The conversion itself is radiation-independent: capital and annual revenue are flat per
  acre, and the site's `annualRevenueCents` never changes with actual solar. Only the
  separate settlement call prices radiation.
- `ENERGY_ECONOMICS` is marked "provisional" in its own doc comment with no calibration band.

## Fix

- `src/farmbench/engine/diversified-enterprises.ts#ENERGY_ECONOMICS`: register both
  technologies in `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` (they are
  currently a bare engine constant) so coverage assertions can see them.

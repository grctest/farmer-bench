# Stage 6 — NAV haircut

Question: does structure damage actually lower asset value and NAV, or is it cosmetic?

## What works

- **source-verified** `applyStructureWeatherDamage` lowers condition and resale value
  together through `applyStructureConditionWrite`, and returns `writeDownCents`. The lat.md
  `scoring#NAV and outcomes#Single-authority valuation adjustments` section documents that
  scoring prices `fullResaleValueCents` with exactly that condition write-down, so the net
  equals the recorded resale value. Damage is therefore not cosmetic.
- **source-verified** a failed structure (`failedAssetStamp`, condition at or below the
  published failure threshold) is flagged `failed` and its service gates refuse until
  `repairInfrastructureAsset` clears it.

## Gaps

- The energy-site structure is *not* an `InfrastructureAssetState`; it is a plain structure.
  `failedAssetStamp` and the infrastructure service derates apply only to the registered
  inventory, so an energy structure at condition 0 is never marked failed and its only
  consequence is the metered derate plus NAV.
- Forced-liquidation applies a 0.5 haircut to structures, so a damaged structure is
  hair-cut twice (condition write-down, then liquidation discount) - intended, but the
  agent cannot see the combined number.

## Fix

- Publish a `structureNavBreakdown` (condition-scaled resale, liquidation haircut, net) on
  `get_nav_breakdown` for the structures bucket.

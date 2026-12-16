# Stage 1 — Orientation

Question: does the agent see panel capacity, contract terms and daily solarMj?

## What works

- **source-verified** `get_enterprise_status` in the diversification tool group reads
  `extendedSystems.diversified.energySites`, whose `EnergySite` records carry `fieldId`,
  `technology`, `acres`, `capitalCents`, `annualRevenueCents`, `capacityKw`,
  `performanceRatio`, `lastSettledYearIndex`, `lastSettledSolarMjTotal`,
  `lastSettledKwhGenerated` and `lastSettledConditionFactor` (written by
  `settleEnergyContracts` in `src/farmbench/engine/diversified-enterprises.ts`).
- **source-verified** the weather view (`observe-views.ts`, `solarMjToday` from the same
  `DailyWeather` agronomy reads) publishes today's radiation beside the Ames anchor gap
  (`solarAnchorGapMj`).
- **source-verified** `convert_field_to_energy` and `settle_energy_contracts` are registered
  in `src/farmbench/tools/registry/diversification.ts` (orders 131 and 132) with hand-written
  schemas, so a native caller can name `technology`, `fieldId`/`field_id` and `acres`.

## Gaps

- The site record has no contract term, buyer or expiry; "annual contract revenue" is a flat
  per-acre catalog number. The agent cannot compare offers because there is only one.
- Capacity is `Math.round(acres × 12 kW)` for solar; there is no panel count, tilt or
  degradation field to inspect.

## Fix

- `src/farmbench/engine/state/advanced-systems-state.ts` (or the diversified seam):
  add `contractEndYearIndex` and `tariffCentsPerKwh` to `EnergySite`, and surface them in
  `get_enterprise_status`.
- `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`: record source
  provenance (`catalog` / `provisional`) beside `capacityKw`.

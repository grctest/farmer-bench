# Stage 5 - Pollination contracts

Re-audit, static only: no runtime probe. **source-verified**.

## What works

- Pollination offers are catalog-priced and accept-before-bloom:
  `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers`
  (lines 59-170) and the accept/cancel handlers (lines 257-564). Contracted
  colonies are reserved through `activePollinationContractColonyIds`
  (`bees.ts`, lines 749-760) and cannot be sold or disposed while accepted
  (`CONTRACT_REVIEW_REQUIRED`).
- Paid pollination requires a briefed hive move (`registry-apiary-upkeep.ts`,
  lines 117-154).
- Settlement is once-keyed (`pollinationDepositOnceKey`,
  `pollinationSettlementOnceKey`) and bloom-spray breaches are derived from
  persisted work orders (`apiary-gates.ts#contractBloomSpray`, lines 67-71).
- Settlement is weather-scaled through `forageIndex`:
  `feeFactor = (1 - fallout.feeDockShare) * forageScale * coverage *
  settlementRiskFactor` (`bees.ts`, lines 1766-1787), with
  `forageScale = max(0.4, min(1, forage))` (line 1775).
- `bloomOverlapDays`, `deliveryBasis` and `settlementRisk` are surfaced on the
  apiary observation when a contract exists (`observe-views.ts`, lines
  4472-4489).

## Gaps

- **No heat term in settlement (H1).** A heat-blasted bloom that survives still
  settles at the same forage factor as a healthy one. Heat only blocks delivery
  by killing the stand (`bees.ts`, lines 1729-1736), which drops the contract
  to the booking fee (lines 1788-1809).
- **The settlement forage model is not the colony's forage model.** Settlement
  calls `forageIndex` with `blooming: true` and the local drought ladder
  (`bees.ts`, lines 1766-1774), while the colony tick uses a field-dependent
  bloom multiplier; the crop-side `canonicalPollinationFactor` uses a third
  model, `forageWeatherFactor`. The same hot, dry day is priced three ways.
- **The 0.4 forage floor dampens drought:** with drought severity 0.8 the
  forage index is 0 but the contract still pays 40% of the fee factor
  (`bees.ts`, line 1775). That may be intended insurance for the beekeeper,
  but it is an uncalibrated floor, not a documented term.
- **The contract's drought severity is the local ladder**, not
  `droughtSeverityForState` (see stage 3), so a regime drought can settle at a
  different cut than the apiary card displays.
- The agent still cannot see a per-contract expected service value before
  settlement; only overlap days and the field-level pollination factor are
  published. (Low, unchanged)

## Verdict

**Functional for the contract mechanics; the heat linkage is missing and the
drought linkage is priced through three different forage models.**

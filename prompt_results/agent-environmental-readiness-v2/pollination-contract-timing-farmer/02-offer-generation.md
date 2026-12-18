# Stage 2 - Offer generation

Re-audit, source-verified; no runtime probe was run.

## What works

- `registry-apiary-contracts.ts#pollinationOffers` (lines 59-208) walks
  `state.fields`, keeps stands whose crop has `pollinationSensitivity > 0`,
  and projects a bloom window from the stand's own GDD: `startOffset` to 50%
  of `gddTarget`, `endOffset` to 70%, divided by one day's `gddForDay` from
  `weatherForRunDay` (lines 79-108). Windows are bounded to days 1-365
  (`boundedDay`, lines 54-56).
- Offers carry `offerId`, `yearIndex`, start/end, fee, `maxHives` (live,
  unreserved colonies), `fieldId`, `cropId`, `acres`, `requiredHives`
  (`ceil(acres * requiredHivesPerAcre)`) and `settlementRisk`; `observationOnly`
  marks a window that already started.
- The fee is calibrated (`calibratedPollinationFeeCentsPerHive`, midpoint of
  `CALIBRATED_APIARY.pollinationContractCentsPerHive` 6500-9000) with a
  seed-derived bid factor of 0.9-1.1 (lines 168-175).
- A nectar-season fallback (lines 194-207) covers a field-less season offer
  when no stand window is available; it is deliberate (BP-07 test, lines
  419-430), but it is `observationOnly` for the whole nectar season, so it can
  only be accepted before the season or for next year (L8).

## Gaps for an agent

- **Offer ids embed mutable GDD-derived days** (lines 178, 196): the same
  logical offer changes id as GDD accrues. `pollinationOfferKey` and
  `STALE_OFFER` mitigate the retry, not the instability (M1).
- **No projected overlap is published.** The window comes from one day's GDD
  repeated into the future; the stand's own projection uses a fixed 12
  GDD/day; `projectedAnthesisDayPercentiles` is not wired (M2).
- **Failed stands still generate offers** - no `stand.stage === 'failed'`
  filter (lines 71-135) (M10).
- **Projection inputs are duplicated:** hardcoded 0.5/0.7 instead of
  `STAGE_GDD_FRACTIONS`, current-year weather for next-year offers, and
  day-365 clamping that can collapse a window (L3).
- **After one acceptance the list rolls to next year** (lines 144-152), and
  the next-year offer reuses this year's stand projection (M9, H3).
- The fallback offer is not labelled speculative (L9).

## Fix

Use `STAGE_GDD_FRACTIONS`, project with a real daily GDD series for the
offer's own year, publish projected bloom start/end and overlap days as
advisory data, skip failed stands, and keep the offer year pinned to the
current year unless the run horizon reaches the next one.

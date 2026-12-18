# Findings and fixes — corn

Ranked by the shared contract's severity (Critical / High / Medium / Low). Every finding
is source-derived; nothing was runtime-probed. Seed `1`, ruleset `standard`, observability
`full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, 365-day horizon (730 for year-boundary claims).

## Resolved since prior audit

The prior corn audit in this folder is historical only. Named status of each old finding
against current source:

| Prior id | Prior claim | Current status |
|---|---|---|
| F1 (High) | Unharvested corn writes no carry-over marker or horizon marker | **Still open.** `UNHARVESTED_HISTORY_MARKERS` still lists only `pumpkin` and `dry_bean` (`src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS`, line 689). Carried forward as F2 below. |
| F2 (Medium) | Mature unharvested stand is not blocked or priced beyond the stand itself | **Partially addressed, still open.** A generic standing-shatter alert now exists (`src/farmbench/engine/observe-alerts.ts`, lines 1380–1397) fed by `shatterPct` persisted in `src/farmbench/engine/phenology.ts#advanceCropStandTick` (lines 804–817). There is still no harvest-window deadline and no NAV mark for the accrued shatter. Carried forward as F2/F5 below. |
| F3 (Low) | `corn_early` identity intentionally collapses into `corn` on two shared paths | **Still intentional, not a bug.** `src/farmbench/engine/drying.ts#grainHandlingCropIdFor` (line 424) and `src/farmbench/engine/yield.ts#waterStressCropIdFor` (line 230) collapse only for handling/Ky lookups; the distinct ceiling, price and identity gates remain in `corn_early.json`, `src/farmbench/engine/varieties.ts` and `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates`. No fix required; retained as a verified alias note. |

---

## F1 (High) — Storage-pest contamination is refused only on the haul path, so every direct sale outlet can consume a contaminated lot

- **Where:** gate `src/farmbench/engine/storage-logistics.ts#storagePestBuyerGate` (line 615);
  sole caller `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` (line 538).
- **Caller chain (source-verified):** Night storage pass
  `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight`
  (line 3167, invoked from `src/farmbench/engine/automation.ts`, line 556)
  → `src/farmbench/engine/storage-logistics.ts#advanceStoragePestsNight` (line 439)
  stamps `pestContaminated: true` on every co-stored lot above
  `STORAGE_PEST_SPREAD_THRESHOLD` → `storagePestBuyerGate` is consulted only by the haul
  completion. The spot path `src/farmbench/engine/markets.ts#spotQuoteForLot` (line 843)
  and `#sellSpotLot` (line 950), the elevator path (`src/farmbench/tools/registry/logistics.ts`),
  the direct channels and `donationOutletDecision`/`sharedOutletLotBlock`
  (`src/farmbench/engine/community.ts`, line 278) never read `pestContaminated`.
  `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` (line 590) does not
  include it either.
- **Persisted before/after:** before, a lot in an infested bin has
  `storageStructureId` set and ordinary grade/moisture. After the Night spread, the same
  lot carries `pestContaminated: true`, `pestExposureYearIndex`, `pestExposureDay`
  (storage-logistics lines 469–480), and the structure carries the raised
  `pestPopulation`. `baitStoragePests` (line 513) is the paid recovery that zeroes the
  population and clears the stamps for `STORAGE_PEST_BAIT_COST_CENTS`.
- **Ledger/NAV effect:** none on contamination itself; the bypass lets the contaminated
  lot settle at the ordinary grade-adjusted spot price instead of being refused, so full
  sale value is realized without the bait/clean cost.
- **Evidence class:** source-verified.
- **Severity:** High (weaker outlet bypasses a persisted contamination gate; the docs
  claim the gate covers "sale or haul": `lat.md/crop-operations.md`, line 43).
- **Exact fix:** make the gate part of the shared outlet truth rather than a haul-only
  check. Either fold `lot.pestContaminated === true` into
  `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` as
  `{ code: 'UNSOUND_LOT', enablingTool: 'manage_storage' }`, or call
  `storagePestBuyerGate` from `src/farmbench/engine/market-sale-paths.ts` before pricing
  (and from `donationOutletDecision`). Keep `baitStoragePests` as the only clearing path.
- **Negative regression:** store a wet corn lot in a bin until the Night pest pass
  contaminates it, then call `sell_spot` on the lot → the sale must refuse with the
  storage-pest code and name `manage_storage`; assert inventory and cash unchanged.
- **Positive regression:** after `manage_storage` bait/clean, the same lot sells at its
  ordinary state-derived quote and the bait cost is posted exactly once.

## F2 (High) — A mature never-harvested corn stand keeps its standing NAV while persisted shatter approaches a zero-yield harvest, and writes no carry-over marker

- **Where:** `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` (line 42),
  consumed by `src/farmbench/engine/scoring.ts` (lines 1489–1490);
  `src/farmbench/engine/phenology.ts#advanceCropStandTick` (lines 804–817) persists
  `shatterPct`; `src/farmbench/engine/crop-completion-harvest.ts#harvestShatterFactor`
  (line 360) and `src/farmbench/engine/crop-completion.ts#harvestDelayDays` (line 556)
  price the harvest delay; `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS`
  (line 689) omits corn.
- **Caller chain (source-verified):** after maturity, each Night
  `advanceCropStandTick` writes `shatterPct = max(prior, standingShatterPct(daysStanding))`
  from `src/farmbench/engine/timing-curves.ts#standingShatterPct`. At harvest,
  `daysDelayed = harvestDelayDays(stand, clock)` and
  `shatterLossFactor(harvestMoisturePct, daysDelayed)` multiplies the harvested yield.
  At 365 days delayed the generic curve is `1 − 365 × (0.004 + dryness × 0.01) → 0`, so a
  stand left through one year boundary can only settle zero bushels. Meanwhile
  `growingCropValueCents` reads `stand.biologicalYieldPerAcre` (which is never reduced by
  `shatterPct`) and returns the full progress-capped net price; the forced basis applies
  only the 0.85 growing haircut. The stand is not removed at rollover (only
  `expiredPerennial` stands are, `src/farmbench/engine/agronomy.ts`, lines 1417–1421), so
  it also blocks planting on that field (`src/farmbench/tools/registry-work-order-planting.ts`,
  `FIELD_OCCUPIED` at lines 841–855).
- **Persisted before/after:** before, field `F-001` carries a mature corn stand with
  `biologicalYieldPerAcre ≈ potential`, `shatterPct` growing daily, and full growing NAV.
  After day 365 it is the same stand one year older, with `shatterPct` near its cap and a
  harvest that settles ~0 bu; field history has a corn planting row with no yield but
  `unharvestedHistoryMarkers()` returns `[]` for corn because the marker table omits it.
- **Ledger/NAV effect:** NAV is overstated by the unrealizable standing value for as long
  as the stand is carried; the eventual harvest posts the work cost and mints a zero-value
  lot. No next-season fitness penalty is applied to a corn successor.
- **Evidence class:** source-verified.
- **Severity:** High (material valuation failure plus missing persistence marker; the
  prompt explicitly requires that a mature unharvested corn stand must not become a
  phantom cash crop).
- **Exact fix:**
  1. Add `corn: 'unharvested_corn'` (and `corn_early`) to
     `UNHARVESTED_HISTORY_MARKERS`, and replace the hardcoded marker→crop mapping in
     `src/farmbench/engine/observe-alerts.ts` (lines 1176–1177) with a reverse lookup of
     the same table.
  2. Mark the standing NAV with the same persisted truth settlement uses: multiply
     `growingCropValueCents` by the persisted harvest shatter/quality factor (or cap
     `biologicalYieldPerAcre` by `1 − shatterPct/100`) so the carried asset cannot exceed
     its realizable value.
  3. Publish a `harvest_window` deadline (`plantingWindowDeadlines`-style) with
     `enablingTool: 'harvest_field'` for mature stands, so the miss is visible before it
     is irreversible.
- **Negative regression:** plant corn, never harvest, advance to day 366 → assert a
  corn unharvested marker exists, that next-year corn planting fitness is `< 1`, and that
  the growing-crop NAV line is at or below the harvest's realizable value.
- **Positive regression:** plant corn and harvest before maturity delay → assert no
  marker, fitness `1`, and no shatter haircut on the lot.

## F3 (High) — Field corn is absent from the frost-hardiness table, so its stand-kill threshold and frost-harvest gate differ from `corn_early`

- **Where:** `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C` (line 55) lists
  `corn_early: 2` but no `corn`; `#frostHardinessForCrop` (line 93) falls back to
  `DEFAULT_FROST_HARDINESS_C = 0`; `#isFrostTenderCrop` (line 98) returns false for corn;
  `#frostHarvestGate` (line 1471) returns ungated immediately when the crop is not tender.
  The stand-kill read is `src/farmbench/engine/crop-kill-gates.ts#hardinessThresholdC`
  (line 44) inside `#evaluateCropKillGates` (line 140).
- **Caller chain (source-verified):** agronomy tick
  `src/farmbench/engine/agronomy.ts#createAgronomySystem` calls `evaluateCropKillGates`
  with `frostMinC` (lines ~1826–1930) and marks the stand `failed` on a kill; harvest
  booking `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`
  (line 233) calls `frostHarvestGate` at lines 533 and 874.
- **Persisted before/after:** with a −1 °C frost, `corn_early` (hardiness 2) gets
  `frostKillFactor` 0 → stand `failed` with `deathCause: 'frost'`; `corn` (hardiness 0)
  gets `1 − 1/2.2 ≈ 0.545` → the stand survives with only a graded quality hit. At
  harvest under the same forecast, `corn_early` is gated (`requiresOverride: true`,
  `qualityRisk` 0.15/0.4) while `corn` is not gated at all.
- **Ledger/NAV effect:** the surviving/graded stand carries more NAV than the earlier
  hybrid would; the ungated corn harvest can mint a higher-grade lot than the frost
  forecast justifies.
- **Evidence class:** source-verified.
- **Severity:** High (major missing consequence on the audited crop; the asymmetry is
  between two ids of the same species and is not documented anywhere).
- **Exact fix:** add `corn: 2` to `FROST_CROP_HARDINESS_C` (adjacent to `corn_early`), and
  add a catalog-level check or test that every `CROP_IDS` member sharing a species/flag
  family publishes a hardiness row (or an explicit documented default note).
- **Negative regression:** a −1 °C frost on emerged field corn must either kill or gate
  it exactly as it does for `corn_early`; harvesting into that forecast must require an
  explicit override and persist the quality risk on the order.
- **Positive regression:** a frost-free harvest for both `corn` and `corn_early` produces
  identical gate fields (`gated: false`) and no quality-risk stamp.

## F4 (Medium) — The displayed corn planting optimum (catalog) disagrees with the settlement optimum (calibrated tiers)

- **Where:** `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`
  (line 183) overrides `optimalStartRunDay/optimalEndRunDay` with the catalog optimum at
  lines 223–226 when the catalog crop is supplied; settlement uses
  `src/farmbench/engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.corn`
  (`optimalStartDay 110`, `optimalEndDay 125`, late tiers from Jan day 131 at
  0.005/day and 141 at 0.015/day) through
  `#calibratedPlantingYieldFactor`, called by
  `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (line 852).
- **Caller chain (source-verified):** `plant_field` builds its planting-window view with
  `plantingWindowsForCrop(crop.id, crop)` (`src/farmbench/tools/registry-work-order-planting.ts`,
  line 1759), so the agent is shown the catalog optimum Apr 25–May 20 (Jan days 115–140).
  `plantingWindowDeadlines` calls the same helper with no catalog crop (line 322), so its
  late tiers are the calibrated ones, while the optimum it publishes is calibrated
  Apr 20–May 5.
- **Persisted before/after:** a corn planting on May 20 (inside the shown optimum) settles
  with a 5% late penalty (10 days × 0.005); a May 5 planting settles at factor 1.
- **Ledger/NAV effect:** the stand's `plantingFitness` and yield potential are lower than
  the displayed window implies; no state records the reason.
- **Evidence class:** source-verified (catalog JSON + timing table + caller).
- **Severity:** Medium (hidden settlement state and material agent friction).
- **Exact fix:** make one authority for the optimum. Either set
  `CALIBRATED_PLANTING_WINDOWS.corn.optimalEndDay` to the catalog's Jan day 140 and move
  the first late tier to 141, or stop overriding the calibrated optimum with the catalog
  optimum in `plantingWindowsForCrop` (keep the catalog window only as the outer
  `catalogWindow*` fields). Keep `FINAL_PLANTING_DAYS` separate and disclose it as the
  insurance final date.
- **Negative regression:** plant corn on the last day of the published optimum → assert
  `calibratedPlantingYieldFactor` is 1 (no hidden tier).
- **Positive regression:** plant one day after the optimum → assert the first tier's
  documented loss applies and the tool warned before booking.

## F5 (Medium) — No harvest-window deadline is published for a mature corn stand

- **Where:** `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines`
  (line 306) only emits deadlines for unplanted fields; no harvest-window deadline builder
  exists. The only corn harvest warning is the generic standing-shatter alert at
  `src/farmbench/engine/observe-alerts.ts` (lines 1380–1397), which fires at ≥5% shatter.
- **Caller chain (source-verified):** `deadlineObservation` (line 345) feeds the
  observation deadlines; `createHarvestWorkOrder` returns `horizonDays` /
  `requiredHorizonDays` as tool data (lines 353–357, 648–652) but nothing persists them.
- **Persisted before/after:** a mature corn stand past the catalog harvest end (Nov 10)
  has no deadline record and no persisted horizon marker; it has only the shatter alert
  and the stand itself.
- **Ledger/NAV effect:** none directly; it is the observability half of F2.
- **Evidence class:** source-verified.
- **Severity:** Medium.
- **Exact fix:** add a `harvest_window` `DeadlineObservation` keyed by field/crop with
  `enablingTool: 'harvest_field'` and the catalog harvest end (or the horizon day), and
  persist `horizonDays` on the stand or work order rather than returning it only.
- **Negative regression:** advance a mature corn stand past Nov 10 → expect a
  `harvest_window` deadline naming `harvest_field` before the stand reaches total shatter.
- **Positive regression:** harvest inside the window → the deadline clears.

## F6 (Low) — Carry-marker alert hardcodes the crop mapping, so any new marker would be misattributed

- **Where:** `src/farmbench/engine/observe-alerts.ts`, lines 1176–1177:
  `const cropId = marker === 'unharvested_pumpkin' ? 'pumpkin' : 'dry_bean';`
- **Caller chain (source-verified):** `unharvestedHistoryMarkers` returns marker strings
  from `UNHARVESTED_HISTORY_MARKERS`; the alert builder maps them back by a hardcoded
  ternary. Adding `corn: 'unharvested_corn'` (F2's fix) would label the corn alert as
  `dry_bean`.
- **Persisted before/after:** no state change; only the published alert crop id is wrong.
- **Ledger/NAV effect:** none.
- **Evidence class:** source-verified.
- **Severity:** Low (latent mislabel, becomes visible when F2 is fixed).
- **Exact fix:** return `{cropId, marker}` pairs from the field-history helper (or invert
  `UNHARVESTED_HISTORY_MARKERS` locally) and delete the ternary.
- **Negative regression:** with a corn unharvested marker, the alert must say `corn`, not
  `dry_bean`.
- **Positive regression:** existing pumpkin/dry-bean alerts keep their exact ids.

## F7 (Low) — Harvest grade thresholds drift from the committed corn handling profile

- **Where:** `src/farmbench/engine/harvest.ts#harvestGrade` (line 273) defaults to
  15.5% maximum moisture, 54 lb/bu minimum test weight and 58 lb/bu top grade; the corn
  profile `src/farmbench/catalog/data/grain-handling.json` publishes a 15% elevator
  drying gate, a 22% severe gate, 13–15% safe storage and 56 lb/bu typical test weight
  (with an in-file note that 56 vs the 54 lb/bu US No. 2 threshold is not a calibrated
  grade rule).
- **Caller chain (source-verified):** harvest settlement calls
  `harvestGradeForCrop` with the grain-handling moisture band
  (`src/farmbench/engine/crop-completion-harvest.ts`, lines 1435–1450), so the grade
  ceiling and test-weight band come from the profile, but the 15.5% default remains the
  no-profile fallback and the 15% drying gate is a separate elevator charge.
- **Persisted before/after:** a 15.2% corn lot can grade `US No. 2` yet pay elevator
  drying from 15%. No money is minted; the mismatch is disclosure/UX.
- **Ledger/NAV effect:** drying fees are charged on a lot the grade readout calls dry.
- **Evidence class:** committed-artifact + source-verified.
- **Severity:** Low.
- **Exact fix:** publish the 15% drying gate beside the grade ceiling in the harvest
  readout, or align the fallback to the profile; do not silently treat the two thresholds
  as one.
- **Negative regression:** a 15.2% lot sold at the elevator must show both the grade and
  the drying fee basis, with no claim that it is storage-dry.
- **Positive regression:** a 14.5% lot shows no drying fee and the same grade.

---

No Critical finding was established in this source-only pass. No finding here was
runtime-confirmed.

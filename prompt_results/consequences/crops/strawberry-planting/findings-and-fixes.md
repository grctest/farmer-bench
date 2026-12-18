# Findings and fixes — strawberry planting

Severity rubric used here (the shared consequence contract's labels): **Critical** = duplicate or minted
cash/NAV, corrupted settlement, or state that cannot be reconciled; **High** = a required consequence class
cannot be triggered, a normal domain refusal becomes a harness fault, or an unrealizable asset is scored;
**Medium** = incomplete propagation/observation/accounting or an economically inverted incentive; **Low** =
disclosure, a dead constant, or metadata inconsistency. All findings are source-verified unless stated;
none is runtime-probed.

## Resolved since prior audit

Prior reports in this folder are **historical** leads only. Each old finding was re-checked against current
source:

- **Prior F1 (no stand-loss state) — still open.** No `standLossPct`/stand-death field exists on
  `PerennialBlockState`, and `recordBlockDiseasePressure` still has no production caller. `perennialBlockHealthFactor`
  is consumed by `perennialBlockFactor`, but nothing in the block's own life writes disease.
- **Prior F2 (`chillHours` published but never consumed) — still open.** `chillHours` occurs only in
  `PERENNIAL_PROFILES`; `crop-zones.ts` chill math is the separate annual vernalization path. See F13.
- **Prior F3 (fruit lots have no cold chain or holding loss) — still open.** Now explicitly documented as
  instant sale (`FRUIT_INSTANT_SALE_BASIS`) rather than an accident, but no cooler/holding seam exists and
  `sellPerennialFruitLot` settles at book value. See F16.
- **Prior F4 (provisional haircut comes from a register tolerance, not a calibration) — still open by design.**
  `fastBearingProvisionalHaircutPct` still reads `SOURCE_REGISTER` tolerance via `findSource`, and no caller can
  remove the haircut. Refinement: the haircut is not disclosed by `get_perennial_profiles`. See F8.

No prior finding is resolved in current source.

---

## F1 (High) — A block can never acquire disease or lose its stand, and `recordBlockDiseasePressure` has no caller

- **Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockDiseasePressure` (definition),
  `#blockStandHealth01`, `#perennialBlockFactor`, `#orchardReplantSuccessorPressure`,
  `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (`strawberry: 'orchard_replant'`),
  `#perennialBlockHealthFactor`.
- **Caller chain:** `establish_perennial_block` → `establishBlock` → `orchardReplantSuccessorPressure` writes
  `diseasePressurePct` only at establishment. `harvest_perennial_block` → `harvestBlock` →
  `perennialBlockFactor` reads it. No tool, Night pass or engine caller invokes
  `recordBlockDiseasePressure`; the only other writer of `diseasePressurePct` is `removeBlock`'s history row.
- **Persisted before/after:** before: block with no `diseasePressurePct`; after a full life: unchanged (no
  stamp). A successor block established on the removed field can start with `diseasePressurePct` 1–100 from the
  predecessor's history row.
- **Ledger/NAV effect:** none directly. At harvest, disease 100 lowers the factor through
  `perennialBlockHealthFactor` to ×0.85, lowering lot quantity, grade and haircut value.
- **Evidence:** source-verified.
- **Exact fix:** (1) add a Night consumer that derives block disease/stand health from a persisted source
  (e.g., pest pressure on the field, frost injury and block age) and calls `recordBlockDiseasePressure`;
  (2) add a persisted `standLossPct` consumed by `perennialBlockFactor` and `harvestBlock`, with a paid
  re-establish/removal recovery; (3) keep `orchardReplantSuccessorPressure` as the only successor writer.
- **Positive regression:** a block with two hard winters and skipped care accumulates disease/stand loss;
  next harvest quantity and grade fall; `perennial:disease:<fieldId>` names `remove_perennial_block`; a paid
  replant on a clean field starts at zero disease.
- **Negative regression:** a healthy, pruned block keeps `diseasePressurePct` absent, `perennialBlockFactor`
  stays exactly neutral on health, and a clean succession (`fieldHistory` without orchard hosts) yields no
  successor pressure.

## F2 (High) — A refused `sample` fruit lot keeps positive NAV and can never be sold

- **Where:** `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (grade thresholds, lot value),
  `#FRUIT_REFUSED_GRADES`, `#sellPerennialFruitLot`; `src/farmbench/engine/scoring.ts#collectRawSums`
  (inventory = `lot.valueCents`).
- **Caller chain:** `harvest_perennial_block` → `harvestBlock` creates a `sample` lot with positive
  `valueCents`; `sell_perennial_fruit` → `sellPerennialFruitLot` refuses it with `QUALITY_REFUSED`; disposal is
  only reachable through `donate`, the `sell_direct` forced-sale branch, or `process_value_added_batch`.
- **Persisted before/after:** before: no lot; after: inventory gains `FRUIT-<fieldId>-<year>` with
  `grade: 'sample'`, `valueCents` ≈ 341,000¢/acre at factor 0.682 (formula:
  `round(acres × 14,000 × factor) × 110 × 0.65 × 0.5`). Nothing writes it down at Night; it remains until paid
  disposal.
- **Ledger/NAV effect:** holding NAV +≈341,000¢ and forced NAV +≈290,000¢ for an asset whose only outlet is a
  2,500¢ cash cost. Disposal then posts `losses` 2,500 / `cash` 2,500 and removes the lot.
- **Evidence:** source-verified.
- **Exact fix:** value refused-grade fruit at zero in the inventory NAV pricer (or at
  `−FRUIT_DISPOSAL_COST_CENTS`), or refuse to mint the lot and route the harvest result directly to the paid
  disposal authority; add a Night write-down if the lot is retained.
- **Positive regression:** an over-thinned/unpruned block harvests a `sample` lot that contributes exactly 0 to
  both NAV bases; `sell_perennial_fruit` returns a registered `QUALITY_REFUSED`; disposal posts −2,500¢ once.
- **Negative regression:** a `US No. 2` lot still contributes its book value and sells at the same value; a
  `US No. 1` lot is unchanged.

## F3 (High) — Sale/disposal refusal codes are unregistered at the dispatcher boundary

- **Where:** `src/farmbench/engine/perennial-blocks.ts#FRUIT_QUALITY_REFUSAL_CODE` (`QUALITY_REFUSED`),
  `#FRUIT_INSTANT_SALE_ONLY_CODE` (`INSTANT_SALE_ONLY`), `#FRUIT_FLOWER_LOT_CODE` (`FLOWER_BUNCH_ONLY`);
  `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODE_LITERALS`, `#DOMAIN_REJECTION_CODES`,
  `#requireToolResultCode`; `src/farmbench/runner/dispatcher.ts#envelope`.
- **Caller chain:** `sell_perennial_fruit` handler returns `result.code` unchanged on failure →
  `envelope` → `canonicalToolCode` (no alias) → `requireToolResultCode` → `isKnownToolCode` is false →
  `TypeError: Unregistered tool result code: QUALITY_REFUSED` → classified as `HARNESS_ERROR` and retained in
  `session.harnessErrors`. The same literals are emitted by `flower-enterprise.ts`.
- **Persisted before/after:** state is unchanged (the handler's rejection returns the input state), but the
  attempt records a harness fault instead of a domain refusal.
- **Ledger/NAV effect:** none directly; a harness fault can taint rankability/attempt scoring.
- **Evidence:** source-verified (the three literals are absent from `tool-codes.ts`; the envelope path is
  `requireToolResultCode(canonical)`).
- **Exact fix:** add the three literals to `TOOL_RESULT_CODE_LITERALS` and to `DOMAIN_REJECTION_CODES` (or map
  them to existing canonical refusals in `LEGACY_TOOL_CODE_ALIASES`).
- **Positive regression:** selling a sample-grade fruit lot returns `status: 'rejected'`,
  `code: 'QUALITY_REFUSED'`, no harness error; a relabelled cooled lot returns `INSTANT_SALE_ONLY`; a flower
  lot returns `FLOWER_BUNCH_ONLY`.
- **Negative regression:** a sound fruit lot still returns `OK` and posts cash; other registered codes
  (`SALE_REQUIRES_LIEN_RELEASE`, `INVALID_SALE`) are unchanged.

## F4 (Medium) — Skipping the annual thin has no consequence, and thinning is economically dominant-negative

- **Where:** `src/farmbench/engine/perennial-blocks.ts#establishBlock` (`cropLoadPct: profile.targetCropLoadPct`),
  `#thinFruit`, `#perennialBlockFactor` (overload branch), `#perennialBlockAlerts`;
  `src/farmbench/tools/registry/perennial-blocks.ts#PERENNIAL_OWNER_HOURS`.
- **Caller chain:** `establish_perennial_block` seeds load at 75; `thin_perennial_fruit` can only set load
  0–100 inside days 90–150; nothing else writes `cropLoadPct`. At harvest the only load penalty is
  `load > 75`.
- **Persisted before/after:** before: `cropLoadPct = 75`; after skipping the thin: still 75 (no stamp). After
  thinning to 75: `lastThinYearIndex`, `lastThinDay`, `cropLoadPct = 75`, −18,000¢/acre and 2 owner hours.
- **Ledger/NAV effect:** skipping saves 18,000¢/acre with no factor change; performing the thin posts
  `labor` 18,000 / `cash` 18,000 for zero yield benefit.
- **Evidence:** source-verified.
- **Exact fix:** make thinning consequential, e.g. set the bearing-year load above target at fruit set (or
  degrade load year over year/with biennial carry-over) so `thinFruit` toward 75 removes a real penalty; or
  remove `thin_perennial_fruit` from required care and the alert set.
- **Positive regression:** after fruit set the block starts above 75; one in-window thin to 75 restores the
  full factor; the alert clears.
- **Negative regression:** a block already at 75 is not penalised, and an out-of-window thin is still refused.

## F5 (Medium) — `frostHarvestGateForField` has no live caller; harvest ignores the frost forecast

- **Where:** `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`;
  `src/farmbench/tools/registry/perennial-blocks.ts` (`harvest_perennial_block` invoke);
  `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C` (`strawberry: -1`),
  `src/farmbench/engine/water-rights.ts#FROST_HARDINESS_PROVISIONAL_CROP_IDS`.
- **Caller chain:** the only frost-gate callers are annual work-order paths (`registry-work-order-harvest.ts`,
  `registry-work-orders.ts`) and advice. `harvest_perennial_block` calls `perennialCapacityGate` then
  `harvestBlock`; `frostHarvestGateForField` (the block-aware wrapper) has no caller, so the provisional
  hardiness and the override decision are never applied to a block harvest.
- **Persisted before/after:** no state change either way; the gap is the absent warning/override record.
- **Ledger/NAV effect:** none directly; the frost risk is not priced into the harvest lot.
- **Evidence:** source-verified (definition plus no caller in `src/farmbench`).
- **Exact fix:** call `frostHarvestGateForField(field, forecastMinC, args.override)` from
  `harvest_perennial_block`; when `requiresOverride`, return `PRECONDITION_FAILED` with
  `enablingTool: 'harvest_perennial_block'` and the gate's warnings/qualityRisk; persist the accepted risk in the
  harvest result.
- **Positive regression:** harvesting a strawberry block under a forecast at/below −1 °C requires explicit
  `override: true` and reports the provisional hardiness; above the threshold no gate appears.
- **Negative regression:** a warm forecast harvests normally with no extra state, and a non-provisional crop
  is unaffected.

## F6 (Medium) — `recordBlockSkippedYear` has no live caller; a skipped bearing year persists no marker

- **Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockSkippedYear`, `#backfillSkippedYears`,
  `#harvestBlock`.
- **Caller chain:** no production caller. `backfillSkippedYears` runs only inside a later `harvestBlock`, so a
  skipped year is marked only if a future harvest happens; removal or a second skip leaves no record.
- **Persisted before/after:** before: no entry for the lost bearing year; after a later harvest: a
  `{year, score: 0, skipped: true}` entry (excluded from the biennial mean and slot).
- **Ledger/NAV effect:** none; skipping a harvest posts no penalty and keeps the block as a NAV asset.
- **Evidence:** source-verified.
- **Exact fix:** add a year-boundary or Night pass that calls `recordBlockSkippedYear` for every bearing block
  with no real record once the crop year closes, and publish it in `perennialBlockView`/`get_perennial_status`.
- **Positive regression:** skip the bearing year → at day 365 the block carries one skipped marker, the alert
  says so, and the next harvest does not duplicate it.
- **Negative regression:** a real harvest writes no skip marker, and backfill does not add a second marker.

## F7 (Medium) — Harvest has no maturity or in-season window beyond the establishment day

- **Where:** `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (age gate and same-day guard only),
  `#perennialBlockFactor`.
- **Caller chain:** `harvest_perennial_block` is admitted any day in `M/A/E`; age 1 satisfies bearing, and the
  only day check is `yearIndex === establishedYearIndex && day <= establishedDay`.
- **Persisted before/after:** a block established day 1 and pruned day 1 can harvest day 2, writing a full
  first-year yield record and lot.
- **Ledger/NAV effect:** full-year lot value realized after one day of growth; it also dodges winter injury
  because the frost stamp is once per crop year and the harvest is already recorded.
- **Evidence:** source-verified.
- **Exact fix:** add a persisted maturity/window gate (e.g. accumulated block GDD or `day > thinEndDay` for a
  bearing-year harvest) consumed by `harvestBlock`, with an override only if it prices a quality discount.
- **Positive regression:** harvest on day 2 is refused `NOT_BEARING`; harvest after the window succeeds.
- **Negative regression:** a second-season block is not blocked by a stale first-season stamp.

## F8 (Medium) — The 50% provisional haircut is not disclosed before commitment

- **Where:** `src/farmbench/engine/perennial-blocks.ts#FAST_BEARING_PERENNIAL_PROVISIONAL`,
  `#fastBearingProvisionalHaircutPct`; `src/farmbench/tools/registry/perennial-blocks.ts#get_perennial_profiles`
  (`provisional` object and `realizableValueCentsPerAcre`).
- **Caller chain:** `get_perennial_profiles` publishes the provisional issue/limitation but not
  `provisionalHaircutPct`; `realizableValueCentsPerAcre` is `yield × price` unhaircut. The haircut is only
  visible after harvest (`harvest_block` data) or at sale.
- **Persisted before/after:** read-only; no state.
- **Ledger/NAV effect:** pre-commitment payback math overstates the realizable value by 2× (1,540,000¢ vs
  770,000¢ per acre).
- **Evidence:** source-verified.
- **Exact fix:** include `provisionalHaircutPct: fastBearingProvisionalHaircutPct()` and a
  `haircutRealizableValueCentsPerAcre` in the strawberry profile row (and in `perennialBlockView`), reading the
  same register tolerance.
- **Positive regression:** `get_perennial_profiles` before establishing shows the 50% haircut and the haircuted
  value; a register edit changes both the disclosure and the lot haircut.
- **Negative regression:** non-provisional profiles carry no haircut fields.

## F9 (Medium) — `sell_product` redirects a strawberry fruit lot to outlets that cannot price it

- **Where:** `src/farmbench/tools/registry/markets.ts#sell_product` (redirect branch),
  `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`.
- **Caller chain:** `sell_product(product: 'strawberry')` → `hasHarvestLot` true → `cropSaleRedirectFor`
  → unit `lb` → `['sell_spot', 'sell_direct']`; `sell_spot` has no catalog crop `strawberry` and `sell_direct`
  has no market price for it, so both dead-end. `sell_perennial_fruit`, the only settling outlet, is never named.
- **Persisted before/after:** no state change; the attempt is refused.
- **Ledger/NAV effect:** none; the lot stays unsold.
- **Evidence:** source-verified.
- **Exact fix:** in `cropSaleRedirectFor`, when the lot's product is a perennial profile id
  (`isPerennialCropId`), return `redirect: ['sell_perennial_fruit']` with the reason.
- **Positive regression:** `sell_product` on a strawberry lot returns the perennial redirect and
  `sell_perennial_fruit` settles the same lot.
- **Negative regression:** bushel grain still redirects to `sell_spot`/`settle_elevator`, and flower bunches
  keep their flower path.

## F10 (Medium) — Block removal strands the establishment balance in the `equipment` account

- **Where:** `src/farmbench/engine/perennial-blocks.ts#establishBlock` (debit `equipment`),
  `#removeBlock` (credit `equipment` by salvage only); `src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS`
  (`equipment`, `structures`, `equipment_disposal_loss`).
- **Caller chain:** `establish_perennial_block` → `establishBlock` posts equipment 600,000 / cash 600,000 for
  a NAV-bearing **structure**; `remove_perennial_block` → `removeBlock` posts cash salvage / equipment salvage.
  No loss is posted for `navBasis − salvage`.
- **Persisted before/after:** after one year of monthly wear (12 × 0.5 = 6 condition points) the structure
  resale is 564,000¢ on a 600,000¢ basis; removal leaves 36,000¢ in the equipment account with no structure.
- **Ledger/NAV effect:** balance-sheet assets and equity stay overstated by the stranded balance while the
  structures NAV bucket is released; the benchmark NAV (state-based) is not affected.
- **Evidence:** source-verified.
- **Exact fix:** post establishment to `structures` (matching the NAV bucket and `sell_structure`), and in
  `removeBlock` post the residual `navBasis − salvage` to `equipment_disposal_loss` in the same balanced entry.
- **Positive regression:** after removal the `structures`/`equipment` balance for `PERENNIAL-<fieldId>` is
  zero and the disposal loss equals the reported `removalHaircutCents`; NAV is unchanged at the holding basis.
- **Negative regression:** a same-year harvest removal (salvage 0) posts the full basis as a loss once, and a
  liened structure still refuses removal.

## F11 (Medium) — Refused-lot disposal through donation and processing bypasses the lien lock

- **Where:** `src/farmbench/engine/perennial-blocks.ts#disposePerennialFruitLot`;
  `src/farmbench/tools/registry/community.ts#disposeRefusedLotForDonation` /
  `#donationPreconditions`; `src/farmbench/tools/registry/value-added-processing.ts#disposeRefusedLotForProcessing`;
  `src/farmbench/tools/registry/market-channels.ts#disposeRefusedLotForForcedSale` (the one path that checks
  `lienSaleStatusForLot` first).
- **Caller chain:** `donate` and `process_value_added_batch` call `disposePerennialFruitLot` for a refused
  grade without any pledge query; `disposePerennialFruitLot` itself has no `lienSaleGuard`.
- **Persisted before/after:** a pledged refused lot is removed from inventory and 2,500¢ is posted, leaving
  the lender's collateral record dangling.
- **Ledger/NAV effect:** `losses` 2,500 / `cash` 2,500; inventory decreases by the lot's value.
- **Evidence:** source-verified.
- **Exact fix:** put `lienSaleGuard(state.programsState?.applications ?? [], lotId)` inside
  `disposePerennialFruitLot` (single authority), returning `SALE_REQUIRES_LIEN_RELEASE` with
  `enablingTool: 'pay_off_lien'`/`'release_lien'`.
- **Positive regression:** a pledged refused lot is refused at donation and processing with the lien code and
  is unchanged; after `release_lien` disposal succeeds once.
- **Negative regression:** an unpledged refused lot still disposes for 2,500¢, and a missing lot returns
  `NO_SUCH_LOT` without a charge.

## F12 (Medium) — Block establishment can race a pending annual planting order or zoned stand

- **Where:** `src/farmbench/engine/perennial-blocks.ts#establishBlock` (checks `field.cropStand` only);
  `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (checks `field.cropStand` only);
  `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`plant_field` block guard at creation).
- **Caller chain:** `plant_field` creates a plant order (it may activate immediately); before it completes,
  `establish_perennial_block` succeeds because there is no stand yet; the order later completes and writes a
  stand onto a field that carries a block. Zoned stands live on zones, which `establishBlock` never checks.
- **Persisted before/after:** field ends with both `perennialBlock` and an annual `cropStand` (or zone
  stands), a state the block-occupancy guard is meant to prevent.
- **Ledger/NAV effect:** both enterprises can harvest on one field; the block factor also multiplies the annual
  stand's quality in agronomy.
- **Evidence:** source-verified.
- **Exact fix:** add one mutual-exclusion authority used by both `establishBlock` and `applyPlantCompletion`
  (and zone planting): refuse while `field.perennialBlock` exists **or** an active plant/harvest order targets
  the field **or** any zone carries a stand.
- **Positive regression:** create a plant order, establish a block, then complete the order → the completion
  is refused and the block remains the only enterprise.
- **Negative regression:** a normal plant order on a block-free field still completes.

## F13 (Low) — `chillHours` is published per profile and never consumed

- **Where:** `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`chillHours`).
- **Caller chain:** no reader anywhere in `src/farmbench`; `crop-zones.ts` chill is the separate annual
  vernalization path.
- **Persisted before/after:** n/a (constant).
- **Ledger/NAV effect:** none today; the published 400 chill hours for strawberry imply a mechanic that does
  not exist.
- **Evidence:** source-verified.
- **Exact fix:** either consume chill in `perennialBlockFactor` (e.g. a bounded winter-chill factor from the
  weather record) or remove `chillHours` from the profile and docs.
- **Positive regression:** a low-chill winter lowers the factor; a normal winter is neutral.
- **Negative regression:** an apple block's chill value does not change when strawberry is edited.

## F14 (Low) — Care-window metadata is inconsistent about next opening

- **Where:** `src/farmbench/engine/perennial-blocks.ts#daysPastWindow`, `#nextWindowOpen`,
  `#perennialBlockAlerts`; `src/farmbench/tools/registry/perennial-blocks.ts#careWindowData`.
- **Caller chain:** alerts always publish `nextOpenDay = startDay` even while the window is open or when the next opening is next year; `careWindowData` publishes `nextOpenDay: startDay` for a closed plain window that has already passed this year (it ignores `nextOpenYearIndex`).
- **Persisted before/after:** n/a (view metadata).
- **Ledger/NAV effect:** none; a misleading deadline can cause a missed window.
- **Evidence:** source-verified.
- **Exact fix:** share one helper that returns `{open, nextOpenDay, nextOpenYearIndex}` and use it in both the alert and `careWindowData`.
- **Positive regression:** on day 200 for a 90–150 window, the alert says next opening is day 90 of the next year; while open, `nextOpenDay` is null.
- **Negative regression:** a wrap-around prune window still reports the same-year day 340 opening when between windows.

## F15 (Low) — The provisional haircut is not scoped to the first bearing year

- **Where:** `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (`provisional = cropId === FAST_BEARING_PERENNIAL_PROVISIONAL.cropId`).
- **Caller chain:** every strawberry harvest, in every season, stamps `provisional: true` and applies the 50%
  haircut, although the profile's provisional basis is the first-year bearing claim.
- **Persisted before/after:** a second-season lot carries the same provisional fields and haircut as the first.
- **Ledger/NAV effect:** second-season gross is halved (e.g. year-2 factor 1.2, ≈1,848,000¢ → 924,000¢).
- **Evidence:** source-verified.
- **Exact fix:** decide and document the scope; if the haircut is meant to be first-year only, gate it on
  `age === profile.bearingAgeYears` and carry the constant id only for that lot; if it is a permanent band on
  the unverified yield/price, say so in `FAST_BEARING_PERENNIAL_PROVISIONAL.limitation` and in
  `get_perennial_profiles`.
- **Positive regression:** the chosen scope is visible in the profile disclosure and matches the lot fields.
- **Negative regression:** a non-strawberry lot is never haircut.

## F16 (Low) — No fruit cold chain or holding loss

- **Where:** `src/farmbench/engine/perennial-blocks.ts#FRUIT_INSTANT_SALE_BASIS`,
  `#sellPerennialFruitLot`; no fruit cooler/quality seam exists.
- **Caller chain:** harvest stamps instant-sale with no holding window; sale settles at book value; storage/cooler tools do not accept fruit lots.
- **Persisted before/after:** holding a fruit lot warm/long changes nothing.
- **Ledger/NAV effect:** none; the mandatory "poor storage" failure class cannot be triggered.
- **Evidence:** source-verified.
- **Exact fix:** add a bounded fruit storage-quality record (cooler requirement, days held, temperature) consumed at sale, or explicitly keep instant sale and disclose it as a deliberate simplification in the profile output.
- **Positive regression:** seven warm days lower the sale value; immediate sale keeps book value.
- **Negative regression:** a properly cooled lot keeps its full book value.

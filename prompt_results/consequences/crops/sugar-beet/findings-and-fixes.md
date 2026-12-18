# Findings and fixes — sugar beet

Severity: Critical / High / Medium / Low. All findings are **source-verified** in the current
`src/farmbench/**` unless marked otherwise. Nothing here was runtime-probed: no dispatcher success,
test result or realized price is claimed. Dynamic ids (field, lot, machine) are placeholders from
state and must be read from a run; no catalog id is invented.

## Resolved since prior audit

Prior reports in this folder are historical only. Each old finding is named and either resolved
(with the implementing symbol) or still open.

| Prior finding | Status | Evidence |
|---|---|---|
| F1 (Medium) — a state-derived value factor above 1 raises payable above the booked lot value | **Resolved (refuted).** The branch still exists in `market-sale-paths.ts#settledLotPriceCents`, but it requires the lot to carry `settledValueFactor` and no production writer stamps that field on any lot. `harvestQualityOverlay` and `applyHarvestCompletion` compute a local factor only to price `valueCentsPerUnit`; `InventoryLotState` has no such field. A factor above 1 therefore cannot lift cash, and the claimed double count cannot occur. | source-verified |
| F2 (High) — unharvested sugar beet writes no carry-over marker | **Still open**, and extended: an unharvested mature stand also sets no plow obligation and cannot be terminated, locking the field. `UNHARVESTED_HISTORY_MARKERS` still lists only `pumpkin` and `dry_bean`. | source-verified |
| F3 (Low) — clamp protection is a flat fee | **Still no defect in the fee**, but a new re-charge path was found: `store_root_crop` can overwrite the paid `protected` stamp (finding F7). | source-verified |

## F1 (High) — Sugar/tare clamp decay compounds quadratically instead of advancing linearly

- **Where:** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (sugar-beet branch,
  around the `quality.cropId === 'sugar_beet'` block) with `SUGAR_BEET_QUALITY_BANDS`,
  `sugarBeetValueFactorForMeasuredQuality` and `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`.
- **Caller chain:** `applyHarvestCompletion` → `harvestQualityOverlay` stamps
  `storageQuality.{sugarContentPct,tarePct,storability,storedYearIndex,storedDay}` →
  `agronomy.ts:2196` Night `advanceStoredCropQuality(state.inventory, clock, structures)`.
- **Defect:** each Night computes `decayDays = min(elapsedSinceStored, 90)` from total age and
  subtracts `0.015 × clampMultiplier × decayDays` sugar points (and adds
  `0.01 × multiplier × decayDays` tare points) from the *already decayed* value. After N nights the
  sugar loss is `0.015 × m × N(N+1)/2`, not `0.015 × m × N`. Past day 90 the full 90-day step is
  applied every night.
- **Persisted before/after:** before, a harvested lot with sugar ≈16.5%, tare ≈6%,
  `storageLossPct` 0; after 20 unprotected nights, sugar ≈13.4%, tare ≈8.1%, grade `sample`,
  `storageLossPct` > 0, lot `quantity` and `valueCents` reduced. After 30 nights sugar is at the
  11% floor and tare ≈10.7%.
- **Ledger/NAV effect:** `valueCents` is written down directly, so inventory NAV falls; no ledger
  entry is posted for the write-down.
- **Evidence class:** source-verified (formula and bands read in source; the day-by-day figures are
  source-derived arithmetic, not a run).
- **Exact fix:** persist the last applied ordinal (e.g. `lastDecayOrdinal` or
  `sugarDecayElapsedDays` on `InventoryStorageQualityState`) and subtract only
  `(elapsed − lastElapsed) × rate`, or keep an immutable harvest snapshot and always recompute from
  it. Clamp once to the published bands. Extend `assertStorageQuality` to validate the new field.
- **Positive regression:** store a beet lot, run 20 protected nights, assert sugar ≈16.2% (linear),
  tare ≈6.2%, grade `US No. 1`, value factor strictly between the harvest factor and 1, and
  `storageLossPct` equal to the quantity loss.
- **Negative regression:** hold 40 wet nights; assert sugar is monotone non-increasing, never below
  `SUGAR_BEET_QUALITY_BANDS.sugarContentPct.min`, tare never above its max, no NaN, and no second
  application when the same Night tick is replayed on the already-decayed state.

## F2 (High) — Frost injury to clamped roots fires only during a seeded `frost` event

- **Where:** `src/farmbench/engine/agronomy.ts:1281` `frost = isEventActive(state.events, 'frost',
  ticks)` and `agronomy.ts:2203` `applyRootFrostExposure(inventory, { tMinC: weather.tMinC, active:
  frost, clock })`; `src/farmbench/engine/crop-quality.ts#applyRootFrostExposure`,
  `#rootFrostExposureLossPct`.
- **Caller chain:** Night agronomy is the only caller. `clampCondition: 'frozen'` is only written by
  `store_root_crop` from a caller-declared observed state; no weather path infers it.
- **Defect:** a hard freeze on an ordinary winter night does nothing to stored roots unless the
  seeded `frost` event is active. The documented "one-night frost exposure loss" is therefore not
  bound to sub-zero temperature.
- **Persisted before/after:** without the event, lot quantity/value/`storageLossPct`/grade are
  unchanged after a −10 °C night; with the event, up to 5% of the lot is removed and a
  `ROOT_FROST_EXPOSURE` notice is appended.
- **Ledger/NAV effect:** quantity and value fall (NAV), no ledger posting.
- **Evidence class:** source-verified.
- **Exact fix:** gate exposure on `weather.tMinC < 0` (optionally scale by the event), and derive
  `clampCondition: 'frozen'` from a sub-zero night while unprotected so the ×3 rot multiplier and
  frost loss share one trigger.
- **Positive regression:** unprotected clamp, −10 °C night → 5% loss, notice, frozen condition.
- **Negative regression:** protected clamp on −10 °C → no loss; unprotected clamp at +5 °C → no loss;
  a second identical Night is not applied twice.

## F3 (High) — Unharvested sugar beet leaves no carry-over marker, no plow duty, and locks the field

- **Where:** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` (pumpkin, dry bean
  only), `#unharvestedCarryoverFitnessFactor`, `#plowObligationFromHistory` (skips records with no
  `yieldPerAcre`); `src/farmbench/tools/registry-work-orders.ts#terminationAllowedForStand` and
  `#createTerminateWorkOrder`; `src/farmbench/tools/registry-work-order-harvest.ts` harvest-window
  refusal; `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` (frost only for
  non-`mature` stands); `src/farmbench/engine/clock.ts#advancePhase`.
- **Caller chain:** plant → never harvest → rollover keeps `cropStand` → `plant_field` returns
  `FIELD_OCCUPIED`; `harvest_field` returns `OUTSIDE_HARVEST_WINDOW` after Nov 15;
  `terminate_crop` returns `NOT_A_COVER` for a healthy mature stand; no frost kill applies to a
  mature stand.
- **Persisted before/after:** before, a mature beet stand and a planting row with no yield; after
  rollover, the same stand and row, `plowRequiredNext` still absent, and no `unharvested_sugar_beet`
  marker. The field is unusable for planting until the next Sep 20–Nov 15 window (or forever if the
  run ends).
- **Ledger/NAV effect:** growing-crop NAV keeps valuing the stand; no lot or cash settlement.
- **Evidence class:** source-verified.
- **Exact fix:** add `sugar_beet: 'unharvested_sugar_beet'` to `UNHARVESTED_HISTORY_MARKERS`; replace
  the pumpkin/dry-bean ternary in `observe-alerts.ts` with a marker→crop map; set the plow obligation
  for an unharvested root season (or allow terminating a mature stand after its harvest window);
  add a harvest-window deadline observation.
- **Positive regression:** plant beet, skip harvest, roll over, plant any successor → fitness < 1
  (0.94 per marker), an `unharvested_sugar_beet` alert, and either a plow obligation or an allowed
  termination.
- **Negative regression:** harvest inside the window → fitness exactly 1, no unharvested marker,
  `sugar_beet_plow_due` present and a till pass clears it.

## F4 (High) — Root tonnes are treated as bushels at the bushel-denominated seams

- **Where:**
  - `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` `sugar_beet: { basePriceCents: 600 }`
    with no `unit` → `marketPriceUnit` returns `'bu'`, while the catalog base is 4,800 ¢/t.
  - `src/farmbench/engine/marketing-contracts.ts#signForwardContract` prices the contract from
    `forwardOfferPriceCents(spotPrice)` → ≈600 ¢ per contract unit (`t`), and
    `#settleDueForwardContracts` prices the shortfall buyback at `spotPrice + 15` per `t`.
  - `src/farmbench/tools/registry/markets-tool-sell-spot.ts` `scheduleHaulBooking` call for a
    non-bushel lot; `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` (no unit gate);
    `src/farmbench/tools/registry/logistics.ts#settle_elevator` (raw market quote, bushel
    semantics); `src/farmbench/engine/elevator.ts#truckLoadsForBushels`/`#freightCostCents`.
- **Caller chain:** `sell_spot` with `enforceDelivery` true (standard `configId`) → `scheduleHaulBooking`
  creates a haul order for a tonne lot → Night/scheduler completes `applyHaulWorkOrder` → the
  tonne lot sits in `elevator` storage → `settle_elevator` settles per "bushel".
- **Defect/consequence:** a sugar-beet forward locks ≈600 ¢/t while the spot path pays ≈4,800 ¢/t;
  the shortfall buyback is ≈615 ¢/t, so defaulting is nearly free relative to the contract's
  opportunity cost; elevator settlement underpays ≈8×; freight is sized for ≈1–2 bushel truckloads
  instead of the ~56 real 25 t loads for 1,400 t.
- **Persisted before/after:** contract `priceCentsPerUnit` ≈600 (plus the published forward
  premium) vs the lot spot basis 4,800; after a shortfall,
  `market.contracts[].status = 'defaulted'` and a `contract_buyback_lien` for
  ≈615 × shortfall.
- **Ledger/NAV effect:** revenue at delivery is ≈1/8 of the spot alternative; the lien is small.
- **Evidence class:** source-verified (profile, unit resolver, contract math); freight/ton figures
  are source-derived arithmetic.
- **Exact fix:** give the `sugar_beet` market profile `unit: 't'` (or convert at every consumer),
  price contracts against the catalog per-unit base for non-bushel crops, convert root weight to a
  canonical unit before haul booking and elevator settlement, and refuse `scheduleHaul` for
  non-bushel lots until the haul path is unit-aware.
- **Positive regression:** sign a beet contract at harvest; assert contract price is within the
  published band of 4,800 ¢/t, not 600; deliver 100 t and settle 480,000 ¢ ± grade.
- **Negative regression:** corn contracts and hauls are byte-identical; `haul_load` on a beet lot
  still returns `VALIDATION_ERROR` unless the unit-aware path is explicitly used.

## F5 (Medium) — A value factor above 1 cannot lift cash

- **Where:** `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`stateFactor`
  branch); readers `src/farmbench/tools/registry/markets-tool-sell-spot.ts` and
  `markets-specialty.ts` read `lot.settledValueFactor`; no writer exists (`InventoryLotState` in
  `storage-state.ts` has no such field).
- **Caller chain:** `sell_spot` → `sellSpotLot` → `spotQuoteForLot` → `settledLotPriceCents`.
- **Before/after:** a high-sugar/low-tare lot has `valueCentsPerUnit` > 4,800 but payable is capped
  at the grade-adjusted base (4,800 × (1 − grade discount)); the 1.2× branch never runs.
- **Ledger/NAV effect:** none beyond the normal sale.
- **Evidence class:** source-verified.
- **Exact fix:** either stamp `settledValueFactor` at harvest with a proven no-double-count invariant,
  or delete the unreachable branch and document the base cap; add an invariant that payable ≤
  `max(book, base × 1.2)`.
- **Positive regression:** a lot with a hand-set `settledValueFactor: 1.2` settles at ≤1.2× base
  (fixture only).
- **Negative regression:** a real harvest lot never carries the field, and a sample-grade lot
  settles at the authoritative quote.

## F6 (Medium) — Co-op delivery premium and patronage are unreachable for sugar beet

- **Where:** `src/farmbench/tools/registry/community.ts#deliver_to_coop` (requires `lot.unit ===
  'bu'`); `src/farmbench/catalog/data/markets/markets.json` `coop_contract.crop_ids` includes
  `sugar_beet`; `src/farmbench/engine/observe.ts` root-lot rows advertise `deliver_to_coop`.
- **Caller chain:** agent reads the clamp row → calls `deliver_to_coop` with a beet lot →
  `VALIDATION_ERROR` with the lot unit.
- **Before/after:** no state change; the 2% premium and patronage split are never booked for beet.
- **Ledger/NAV effect:** none (the alternative forward contract still settles).
- **Evidence class:** source-verified.
- **Exact fix:** make `deliver_to_coop` unit-aware for root lots (or remove `sugar_beet` from the
  co-op channel) and point the clamp alert at a tool that can act on the lot.
- **Positive regression:** a beet lot delivered to the co-op books the premium and patronage once.
- **Negative regression:** a non-member gets `PRECONDITION_FAILED` with `join_coop`; an empty
  inventory gets `UNKNOWN_LOT`.

## F7 (Medium) — Paid clamp protection can be erased and re-charged

- **Where:** `src/farmbench/tools/registry/storage.ts` `store_root_crop` (`clampCondition:
  observedClampCondition ?? quality.clampCondition` patch) vs `#protectClampPaid` and
  `src/farmbench/engine/crop-quality.ts#protectClampLot`.
- **Caller chain:** `protect_clamp` → `store_root_crop` with `clampCondition: 'frozen'` →
  `protect_clamp` again.
- **Before/after:** protected, storability s; after overwrite, `frozen`; after second protect,
  `protected`, storability `min(0.95, s + 0.1)` and another 1,200 ¢ charged.
- **Ledger/NAV effect:** two `storage`/`cash` postings; small NAV benefit.
- **Evidence class:** source-verified.
- **Exact fix:** never overwrite `protected` with an observed condition; persist an irreversible
  `clampProtectionPaidYear/Day` and refuse a second charge; cap the storability ratchet.
- **Positive regression:** protect once → 1,200 ¢; second protect → `PRECONDITION_FAILED`, no post.
- **Negative regression:** store with `frozen` before any protection → condition stored, then one
  protect charge works.

## F8 (Medium) — `clampHoldDays` is persisted but not consumed; the 20-day and 30-day windows disagree

- **Where:** `src/farmbench/engine/crop-quality.ts#rootHoldingDays` (`(min+max)/48`, sugar beet
  `(240+720)/48 = 20`), `#rootHoldingWindowStatus`; `src/farmbench/engine/observe.ts` root rows and
  `clampOverrun` (>30); `store_root_crop` validation 10–30.
- **Caller chain:** `store_root_crop` writes `clampHoldDays`; the holding alert ignores it.
- **Before/after:** a legal 30-day plan is flagged exceeded on day 21 by `rootHoldingAlerts`, while
  `CLAMP_HOLD_EXCEEDED` waits for day 31.
- **Ledger/NAV effect:** none directly.
- **Evidence class:** source-verified.
- **Exact fix:** use `clampHoldDays` when present (bounded 10–30) as the holding window, or publish a
  single window authority and remove the duplicate clock.
- **Positive regression:** `clampHoldDays: 30` → no holding alert through day 30.
- **Negative regression:** no plan → the catalog 20-day alert fires.

## F9 (Medium) — Harvest-window, standing-frost, clamp-frost and beet handling risks are not observable

- **Where:** `src/farmbench/engine/observe-alerts.ts` (pumpkin-only frost and potato/pumpkin-only handling alerts), no `harvest_window` deadline in `observe*.ts`.
- **Caller chain:** observation is rebuilt per round; the harvest window is only enforced when a harvest is booked.
- **Before/after:** no alert before the loss; `OUTSIDE_HARVEST_WINDOW`, `FROST_RISK` and
  `ROOT_FROST_EXPOSURE` appear only at/after the action.
- **Ledger/NAV effect:** none (advisory gap).
- **Evidence class:** source-verified.
- **Exact fix:** add a sugar-beet harvest-window deadline, a standing-crop frost forecast alert, a
  clamp frost alert (min forecast vs unprotected), and include `sugar_beet` in the handling-risk alert.
- **Positive regression:** at day 250 with a mature beet stand, an alert names `harvest_field` and
  the Nov 15 deadline.
- **Negative regression:** other crops' alert counts are unchanged.

## F10 (Low) — `protect_clamp` is dispatched but not advertised on `manage_storage`

- **Where:** `src/farmbench/tools/registry/storage.ts` `manage_storage` description and dispatch.
- **Caller chain:** an agent reading `manage_storage` never sees the action; only
  `store_root_crop`'s description mentions it.
- **Exact fix:** list `protect_clamp` and its 1,200 ¢ price in the `manage_storage` description.
- **Positive regression:** the description contains the action and cost.
- **Negative regression:** no schema change for other actions.

## F11 (Low) — Root Night write-downs have no ledger counterpart and no replay stamp

- **Where:** `crop-quality.ts#advanceStoredCropQuality`/`#applyRootFrostExposure` vs
  `market-system.ts` grain shrink posting.
- **Before/after:** lot value falls with no `losses`/`inventory` entry; re-running the same Night applies again (see F1).
- **Exact fix:** decide the accounting (post a cash-neutral write-down or document books-vs-NAV), and add the ordinal stamp from F1.
- **Positive regression:** one Night tick → one write-down; ledger delta zero or exactly one balanced pair.
- **Negative regression:** grain shrink unchanged.

## F12 (Low) — Catalog/engine pollination mismatch for sugar beet

- **Where:** `src/farmbench/catalog/data/crops/sugar_beet.json` `pollination_effect: null` vs
  `src/farmbench/engine/bees.ts#CROP_POLLINATION` `sugar_beet: [0.25, 0.35]`.
- **Exact fix:** publish a light pollination effect or remove the beet row.
- **Positive regression:** hive placement changes beet value only by the published sensitivity.
- **Negative regression:** no hives → factor 1.

## F13 (Low) — Zoned GDD fallback base differs from the catalog

- **Where:** `src/farmbench/engine/crop-zones.ts#ZONE_GDD_BASE_C` `sugar_beet: 5` vs catalog
  `gdd.base_c: 4.4` (used only when `input.baseTempC` is absent at `crop-zones.ts:532`).
- **Exact fix:** derive the fallback from the catalog row.
- **Positive regression:** a zoned beet stand accrues GDD at 4.4 °C.
- **Negative regression:** a stand with an explicit base is unchanged.

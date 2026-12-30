# Gate 08 — Valued and refused correctly

**Verdict: Partially functional.**

The grain-lot, elevator, contract and settlement outlets correctly refuse cash
for a null-price `cover_mix` (`base_price: null`, `handling_class: 'cover_crop'`),
and the service credit is the intended settlement. However, the forage enterprise
can still mow, bale and sell `cover_mix` hay for cash, and the service credit is
a flat 5,000¢/ac paid even when the stand failed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action | `harvest`/`harvest_mature` (grain), `sell_spot`/`settle_elevator`/`sell_direct`, `sign_marketing_contract`, `manage_forage` (`mow_forage`/`rake_forage`/`bale_forage`), `sell_forage` |
| Registration / availability | `field_work`, `markets` phases `M/A/E` |
| Handler | `createHarvestWorkOrder`; `applyHarvestCompletion`; `harvestToInventory`; `harvestZone`; `settledLotPriceCents`; `buildSettlementTicket`; `baleForage`; `sellForage` |
| Engine mutation | refusal returns state unchanged; `applyCoverTermination` posts `other_income`/`cash` service credit |
| Scheduler / Night caller | harness work order completion; `applyFieldOperationCompletion` |
| Persisted state | `state.inventory`, `state.ledger`, `state.finance.cashCents` |
| Observation / alert | `coverMix.unsellable: true`, `harvestMeans: 'termination_or_grazing'`, `economicLoop: 'soil_service_credit_plus_next_crop_credit'` |
| Recovery action | `terminate_crop` / `graze_cover_crop` |
| Buyer / disposal gate | see refusals below |
| Ledger / NAV | `soilServiceCreditCents` sums `cover_mix soil service credit` memos; growing cover has `yield_ceiling: null` and `referencePriceCentsPerUnit = 0` in its stand valuation, so `growingCropValueCents` returns `0` |
| Evidence class | `source-verified` |

## Cash-refusal checks (source-verified)

1. **`harvestToInventory`**: `input.handlingClass === 'cover_crop' ||
   input.basePriceCentsPerUnit === null` → throws
   `UNSELLABLE_CROP: ... cannot be minted as a saleable lot`.
2. **`createHarvestWorkOrder`** (whole field): `crop.base_price === null` →
   `UNPRICED_CROP` before any harvest order is created. (`cover_mix` has
   `base_price: null`.)
3. **`harvestZone`** (zoned harvest): `stand.cropId === 'cover_mix' ||
   referencePriceCentsPerUnit <= 0` → throws `UNSELLABLE_CROP`.
4. **`settledLotPriceCents`**: null `basePriceCentsPerUnit` or non-positive
   grade-adjusted market price → `priceCentsPerUnit: 0`,
   `settledValueCentsPerUnit: null`, `refusal: unsellableCropRefusal(...)`.
5. **`sign_marketing_contract`**: `crop.base_price === null` → `VALIDATION_ERROR`
   ("crop has no contract price profile").
6. **`harvestToInventory` is the single lot-mint choke point**: a cover_mix lot
   cannot be created even if a processor tries.
7. **`applyHarvestCompletion`** contains an `isCoverTermination` branch that would
   clear the stand and bank unscaled N if reached; it is unreachable through the
   public harvest tool (blocked by `UNPRICED_CROP`), so it is a latent risk (F9).

## Actual cash leakage (F4) — the refusal is incomplete

`FORAGE_CROPS.cover_mix` exists in `src/farmbench/engine/forage.ts`
(`baseQuality: 70`, `yieldKgHa: 4000`) and `COVER_FORAGE_STANDS` includes
`cover_mix`. `manage_forage` (`mow_forage` → `rake_forage` → `bale_forage`) can
mint a `hay` inventory lot from a `cover_mix` stand, and `sell_forage` pays cash
at the catalog hay price (no `cover_mix` exclusion). This bypasses the
`harvestToInventory` / `harvestZone` / `UNPRICED_CROP` refusals — an unsellable
crop becomes cash.

## Service credit valuation (F3)

`applyCoverTermination` posts `5,000 × field.acres` when `isCoverMix` and not
already posted; the amount does not depend on `biomassFraction`. A late-seeded
or frost-failed cover therefore receives the full "ecological service" payment,
contradicting the "failed ecological service" consequence.

## Verdict rationale

- No grain-lot cash is possible (correct).
- Cash for a cover crop is still possible through forage hay (incorrect).
- The service credit is not quality/ biomass-gated (incorrect).

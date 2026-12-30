# Stage 10 — Sale economics by quality grade

**Stage verdict:** Functionally correct on the price-authority seam, with one economics caveat:
the graded `alfalfa` outlet and the `sell_forage`/`hay` outlet use different price bases (F-11).

## Public tools and schema

| Tool / action | Where | Notes |
|---|---|---|
| `sell_spot` | `markets-tool-sell-spot.ts:123` | spot elevator quote; channel lists `alfalfa` |
| `sell_forage` | `markets.ts:1125` | sells `hay`/`silage` lots; caller price ignored |
| `sign_marketing_contract` / `sell_contract` | marketing-contracts / markets | forward contract |
| `settle_elevator` / `deliver_to_coop` | logistics | grain outlets; coop channel does **not** list alfalfa |

Channels that list `alfalfa`: `spot_elevator`, `direct_csa` (`markets.json`). `coop_contract`
does not.

## Closed loop trace

| Element | Symbol | Evidence |
|---|---|---|
| Catalog reference | `base_price = 15,000 ¢/t` | source-verified |
| Specialty membership | `SPECIALTY_CROP_IDS` includes `alfalfa` | source-verified |
| Grade haircuts | `GRADE_DISCOUNTS`: `US No. 1` 0, `US No. 2` 0.02, `sample` 0.15 (`grade-discounts.ts`) | source-verified |
| Single price authority | `settledLotPriceCents` (`market-sale-paths.ts:645`) used by spot, forage, direct, contract, elevator, lease and logistics paths | source-verified |
| Caller price blocked | `sell_spot`/`sell_forage` ignore caller price; `anti-mint.test.ts` drives adversarial callers | committed-artifact |
| Grade from lot | `effectiveGradeForLot` preserves the persisted lot grade and cannot be cleared by a caller label | source-verified |
| Contract fallback | `CONTRACT_DISCOUNTED_CROPS` includes `alfalfa`; `CONTRACT_FALLBACK_FACTOR = 0.8`; applied at harvest to `valueCentsPerUnit` via `settlementMode` (`crop-completion-harvest.ts:1038-1044`) and capped at every sale | source-verified |
| Settlement ticket | `buildSettlementTicket` carries `gradeDiscountCents`, `moisture_shrink`, `drying_charge`, `freight` (`elevator.ts:884`) | source-verified |
| Hay outlet pricing | `sell_forage` prices from products `hay` 18¢/kg × RFV (max 100) × (1 − spoilage) capped by lot value, then grades via `settledLotPriceCents` | source-verified |
| Hay elevator terms | `elevatorLot` is true only for `bu`/oilseed grain lots, so hay takes no drying/shrink/freight in `sell_spot` | source-verified |

## Observed/effective economics

- US No. 1 pays 100% of the quote; US No. 2 is 98%; sample is 85%. A lower grade can never be
  relabelled upward because the grade is on the lot and enforced by `effectiveGradeForLot`.
- Without an open buyer contract, the `alfalfa` lot book is 0.8× the catalog price and the
  payable at every outlet is capped by that lot value (no money mint).
- `sell_forage` uses the `hay` product price (18¢/kg ≈ $180/t), not the `alfalfa` 15,000¢/t
  reference — the two loops disagree (F-11).

## Evidence matrix

| Requirement | Result | Evidence class |
|---|---|---|
| Reference 15,000¢/t, specialty membership | pass | source-verified |
| `GRADE_DISCOUNTS` applied at every outlet | pass (`settledLotPriceCents`) | source-verified |
| US No. 2/sample earn strictly less than US No. 1 | pass | source-verified / committed-artifact (ALF-04) |
| Caller price cannot be used | pass | committed-artifact (`anti-mint.test.ts`) |
| Freight and shrink charged | partial — grain only; hay outlet sets `dryingFee=0`/no shrink | source-verified |
| `contractSettlementMode` / 0.8 fallback | pass | source-verified |
| Unsold lot cannot mint money | pass | source-verified |
| One consistent price basis for both loops | **fail (F-11)** | source-verified |

## Notes

- `CONTRACT_SALE_STRICT_CROPS` limits strict no-contract refusal to potato/pumpkin; alfalfa is in
  `CONTRACT_FALLBACK_AUTHORISED_CROPS`, so an unsigned lot remains saleable at 0.8×.
- `sell_forage` validates product ∈ {hay, silage}; an `alfalfa` product lot from `harvest_field`
  is rejected there and must use `sell_spot`.

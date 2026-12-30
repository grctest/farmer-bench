# Stage 10 — Sale economics by quality grade

**Verdict: Partially functional** (source-verified). No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
| --- | --- | --- |
| No `sell_spot` / buyer price for cover_mix | `cover_mix.json#base_price = null`; `spotQuoteForLot` raises `UNPRICED_CROP` for null-price crops | source-verified |
| No grade discounts drive cash | `GRADE_DISCOUNTS` never reached for cover_mix because no lot can be minted | source-verified |
| `settledLotPriceCents` cannot create a cover-mix sale | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; a null-price/unsellable lot is refused; no cover_mix lot exists to price | source-verified |
| `buildSettlementTicket` never sees a cover-mix lot | `harvestToInventory` throws before any lot; `buildSettlementTicket` only receives priced lots | source-verified |
| Service credit = 5,000 ¢/ac posted once | `crop-operations.ts#applyCoverTermination` `postLedgerEntry` (`cash` debit / `other_income` credit, `SOIL_SERVICE_CREDIT_MEMO: <field> year <n>`), guarded by `coverCreditAlreadyPosted` and `serviceCreditPostedYearIndex` | source-verified |
| Service credit visible in scoring | `src/farmbench/engine/scoring.ts#soilServiceCreditCents` sums unique memos; `scoreFarmRun` adds `serviceCreditCents` when > 0 | source-verified |
| N and rotation/weed carryover economics | see Stage 2 and 3 (soil N credit, `refinedRotationQualityFactor` ×1.02, `rotationWeedPressure` −0.05) | source-verified |
| Zoned path does not post the service credit | see F1 | source-verified |
| Service credit not biomass-gated | see F2 | source-verified |

## Trace

- **Ledger:** `src/farmbench/engine/ledger.ts#postLedgerEntry`, `SOIL_SERVICE_CREDIT_MEMO` (line ~144).
- **Settlement:** no sale settlement path applies; `rainfed` cover_crop has no price.
- **NAV:** the credit lands in `cash` (asset) and `other_income`; `scoreFarmRun` reports `serviceCreditCents` beside profit; `soilServiceCreditCents` de-dupes by memo.
- **Invariants:** `cash` is derived from the ledger (`accountBalanceCents`), and the credit is posted atomically; no `serviceCreditPostedYearIndex` invariant (F13).

## Gaps

- The service credit is missing on the default zoned path (F1).
- The credit is not gated by biomass/failure (F2).
- `plant_field` seed cost is 0 without seed inventory (F7) — an economic distortion of the service loop.
- Every outlet enforcement: because no `cover_mix` lot can ever exist (`harvestToInventory`/`harvestZone` refuse), the no-sale rule holds at the lot-mint choke point; `settledLotPriceCents` is defensively correct if a lot were forced.

**Verdict: Partially functional.** The "no sale, ecological-service-only" design is real and defensible; the credit is one-time on the whole-field path but missing on the zoned route and not biomass-coupled.

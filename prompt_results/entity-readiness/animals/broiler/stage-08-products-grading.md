# Stage 8 - Products and quality grading

**Entity:** `broiler`. **Scenario:** seed `farmer-seed-12`, `realism_v1`, 300 chicks, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** Meat-chicken grading is state-derived and no daily NAV gain accrues for a growing batch, but the two processing outlets settle the same batch on different weight bases (B-F01).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `process_livestock`, `send_to_processing`, `sell_product` for meat-chicken/manure.
| Reachable | PASS | Owned herd, maturity gate on processing, weighed pen for the markets outlet.
| Executed | PASS | Both outlets remove head, mint/settle a meat-chicken lot, post cash once.
| Effective | PARTIAL | Grade is state-derived (weight, health, welfare, disease, FCR), but quantity basis differs: markets applies 72% dressing; process_livestock uses full live lb.
| Observable | PASS | Grade and processing quality on the lot; `payoutBasis` string in markets.
| Settled / durable | PASS | Lot and cash persist; late-sale haircut applied once.
| Repeatable | PASS | Further batches.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Live-only NAV | engine | every herd | `livestockNavValueCents` | opening value x head/health/condition ratios; no weight term | scoring | herd value | NAV lines | no weight gain | `zone-observability.ts#livestockNavValueCents` | source-verified |
| Process (farm) | `process_livestock {herdId, headCount, product: meat-chicken}` | broiler herd | `process_livestock` | remove head, mint lot at live lb x 130c, grade from state | n/a | inventory lot, herd head | result | inventory debit | `tools/registry/animal-care.ts#process_livestock`; `animal-enterprises.ts#livestockProductLotAmounts` | source-verified |
| Process (markets) | `send_to_processing {herdId, headCount, species: broiler}` | processor capacity | markets handler | remove head, pay `weightLb * 0.72 * 130c * grade` | n/a | slot ledger, herd head | `payoutBasis` | cash/sales | `tools/registry/markets.ts` broiler branch | source-verified |
| Grade | both | herd state | `meatChickenGrade` | weight vs 3.5, health, welfare, disease, FCR bands | n/a | lot `processingQuality` | grade | grade multiplier | `livestock-processing.ts#meatChickenGrade` | source-verified |
| Sell lot | `sell_product {product: meat-chicken}` | inventory lot | `sellLivestockProduct` | settles grade multiplier | n/a | lot | sale data | cash | `registry-livestock-sales.ts#sellLivestockProduct` | source-verified |

## Findings in this stage

- **B-F01 (High)** - for a 3.5 kg bird (7.72 lb), `send_to_processing` pays `7.72 * 0.72 * 130 = 722c` before grade, while `process_livestock` mints a lot worth `7.72 * 130 = 1,003c` before grade - about 39% more for the same bird, with no dressing yield in the farm outlet and no weighed-pen requirement. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#b-f01).

## Positive evidence

- No daily unrealized gain: herd NAV scales book value by head/health/condition, not live weight; broiler daily product units are 0. `live_sale_only` is a readout unit in `livestock-depth.ts`, and the underlying behavior (value only at sale) holds.
- `meatChickenGrade` is derived from persisted weight, health, welfare, disease/quarantine and FCR; a caller grade or weight is ignored.
- A diseased, quarantined or low-welfare batch grades `processing`, and a bad FCR caps at C.

## Negative evidence / gaps

- Two outlets, two weight bases (B-F01); the markets outlet requires a weighed pen while the farm outlet will price an unweighed herd from the species default.
- `live_sale_only` has no enforcement code; it is descriptive. No accrual path was found, so this is a documentation note, not an active defect.

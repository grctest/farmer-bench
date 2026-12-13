# Stage 8 - Products and quality grading

**Entity:** `beef_cow_calf`. **Scenario:** seed `farmer-seed-13`, `realism_v1`, 6 cows, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** A calf/cull grade is derived from persisted weight, condition, welfare and marbling, and caller labels are ignored; but the settlement basis for a beef calf is a flat per-head catalog price, so live weight above the wean gate does not change what the calf is worth (C-F04).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `process_livestock` (beef-calf, cull-cow), `send_to_processing`, `sell_product`, `wean_calves`, `get_cull_quote`. |
| Reachable | PASS | Wean eligibility (age 180 d, weight floor) gates the beef-calf product; cull-cow through the gate. |
| Executed | PASS | `removeHead` retires head, mints a lot with `processingQuality`; `recordSale` settles.
| Effective | PARTIAL | Grade multiplier applies, but quantity is head count at a flat 150,000c/head; weight does not price.
| Observable | PASS | Grade, processing quality, payout basis, wean premium.
| Settled / durable | PASS | Lot and cash persist; premium carried on the lot.
| Repeatable | PASS | Further calves/culls.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Wean tag | `manage_livestock action=wean` | beef herd, eligible | `weanFollowup` | `weanedHead +=`, premium quoted | n/a | `herd.weanedHead` | premium per head | none | `registry-livestock-followups.ts#weanFollowup` | source-verified |
| Process calf | `process_livestock {product: beef-calf}` | eligible | `process_livestock` | remove head, mint lot `150000c x head`, grade `calfCullGrade` | n/a | inventory lot, herd | result | inventory debit | `tools/registry/animal-care.ts#process_livestock` | source-verified |
| Grade | processing | herd state | `calfCullGrade` | A/B/C from BCS, welfare, weight, marbling EPD | n/a | lot quality | grade | grade multiplier at sale | `livestock-processing.ts#calfCullGrade` | source-verified |
| Sell | `sell_product {product: beef-calf}` | inventory lot | `sellLivestockProduct` | grade multiplier, welfare premium | n/a | lot | sale data | cash | `registry-livestock-sales.ts#sellLivestockProduct` | source-verified |
| Cull cow | `cull_livestock` / `process_livestock {cull-cow}` | beef herd | cull handler | remove head, payout from state quote | n/a | herd, genetics | class/reason | cash | `tools/registry/animal-care.ts` cull handler | source-verified |

## Findings in this stage

- **C-F04 (Medium)** - `livestockProductLotAmounts` for a head-priced product sets `quantity = headCount` and `valueCents = 150000 * quantity`; weight is not an input. A 180-day calf (about 387 kg on the curve) and a 500-day calf both settle 150,000c before grade. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#c-f04).

## Positive evidence

- The grade is state-derived: caller `grade`, `weightKg`, `avgWeightKg` and `daysSinceBirth` are ignored and reported.
- A thin, low-welfare or sick animal grades below a finished one; the grade multiplier prices it at sale.
- Weaning records a real premium (`weanWeightKg * 20c` per head) that is carried on the lot, so weaned calves are worth more than unweaned ones at the same catalog price.
- Cull-cow pricing is state-derived (class, months late, condition, procedure history) and a caller price is ignored.

## Negative evidence / gaps

- Weight above the wean gate is not priced (C-F04), so holding a calf longer only adds feed cost.
- The calf is not a separately tracked animal: processing a "beef-calf" head count removes generic head from the dam herd, which can retire cows (see C-F01).

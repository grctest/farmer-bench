# Stage 4 — Discounts

Do heat or rain delays produce real weight and quality discounts, and how do they settle?

## What works

- **A miss cuts the receivable.** `penaltyPct` is `15` for a welfare refusal, otherwise `10 + round(weatherSeverity * 10)` (so 10–20%). The Night block computes `reducedAmount = round(amount * (1 - penalty/100))` and writes it back to the item (`src/farmbench/engine/livestock.ts`), so the cash actually received later is smaller.
- **The discount is deterministic and tied to the same severity** used for the miss probability, so a wetter/hotter day produces a deeper cut.
- **Sale-time quality discounts are state-owned.** `sellLivestockProduct` derives quality from persisted lot grade, apiary honey grade, egg shell quality and the meat-chicken processing snapshot rather than caller labels; caller-supplied price/quality args are rejected or reported as ignored (`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`).

## What is broken or missing for an AI agent

- **The penalty is never posted to a loss account.** At sale the receivable is debited at full `revenueCents` (`entries` in `sellLivestockProduct`: `receivables` debit `revenueCents`). After a miss only `reducedAmount` is ever collected by `settleProcessingItems`, which credits `receivables` by the reduced amount. The difference stays as an unexplained `receivables` balance and no loss/expense entry records it, so the ledger overstates receivables and P&L never reflects the weather discount. The cash effect is real; the accounting is not. (Medium.)
- **No weight or quality discount is modeled on the animal.** The discount is a flat percentage of the payment; there is no carcass shrink, grade drop or weight dock driven by heat/rain delay, despite the stage description naming "weight and quality discounts". The processor grade path (`swineCarcassGrade`, `sheepCarcassGrade`, `meatChickenGrade`) responds to quarantine and processing quality, not to weather delay.
- **The agent cannot see the penalty before selling.** `penaltyPct` is only revealed in the post-miss notice; the channel-terms readout in stage 1 does not publish the 10–20% schedule.

## Key references

- `lat.md/marketing-channels.md#Specialty contracts`, `lat.md/events-markets.md#Event magnitude and breadth`
- `src/farmbench/engine/livestock-health.ts#processorPickupOutcome`
- `src/farmbench/engine/livestock.ts` (reduced amount write-back)
- `src/farmbench/engine/market-system.ts#settleProcessingItems`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`

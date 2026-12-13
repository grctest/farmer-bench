# Stage 9 - When to sell, and price by quality

**Entity:** `feedlot`. **Scenario:** seed `farmer-seed-14`, `realism_v1`, 20 head, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** Readiness, withdrawal and grade multiply the price, and the late-sale haircut exists; but the cents-per-pound depends on the outlet (FF-F03).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `process_livestock`, `send_to_processing`, `sell_product`, `get_cull_quote`.
| Reachable | PASS | Owned herd; readiness for graded-carcass; weighed pen for markets.
| Executed | PASS | Gate -> removal -> lot/cash.
| Effective | PARTIAL | Weight x grade x price; outlet weight basis differs (FF-F03).
| Observable | PASS | Readiness reason, grade, payout basis, late flag.
| Settled / durable | PASS | Cash once; book value derecognized.
| Repeatable | PASS | Further pens.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Readiness | `process_livestock graded-carcass` | feedlot | `cullClassForHerd` | not_ready refused with enabling feed tool | n/a | weight/health | reason | n/a | `livestock-cohorts.ts#cullClassForHerd` | source-verified |
| Withdrawal | any sale | feedlot | unified gate | refuse | n/a | ticks remaining | cause | none | `livestock-health.ts#withdrawalTicksRemaining` | source-verified |
| Late sale | non-live sale | feedlot | `applyLateSaleDiscountCents` | bounded haircut | n/a | flag | late flag | lower settlement | `livestock-processing.ts#applyLateSaleDiscountCents` | source-verified |
| Settlement | outlets | both | `postLedgerEntry` / `recordSale` | cash/sales | n/a | ledger | receipt | once | `ledger.ts#postLedgerEntry` | source-verified |

## Findings in this stage

- **FF-F03 (High, primary stage 8)** - outlet-dependent weight basis means "price by graded lb" is not one settled truth. [findings-and-fixes.md](findings-and-fixes.md#ff-f03).

## Positive evidence

- Too-early sale is refused on the farm carcass path with a specific `NOT_READY` and an enabling tool, not a generic validation error.
- Too-late sale is priced through the shared late-sale discount.
- A caller cannot override weight, grade or price.

## Negative evidence / gaps

- The outlets disagree on pounds (FF-F03).
- The live-head outlet bypasses only market readiness (documented), not disease/withdrawal gates.

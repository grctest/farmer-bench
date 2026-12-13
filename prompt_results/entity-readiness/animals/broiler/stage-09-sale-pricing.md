# Stage 9 - When to sell, and price by quality

**Entity:** `broiler`. **Scenario:** seed `farmer-seed-12`, `realism_v1`, 300 chicks, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** The maturity gate, state-derived grade, withdrawal block and late-sale haircut are live; the price a pound earns depends on which outlet is used (B-F01).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `process_livestock`, `send_to_processing`, `sell_product`, live-head sale, `get_cull_quote`.
| Reachable | PASS | Owned herd; processor slots; weighed pen for markets.
| Executed | PASS | Gate -> removal -> lot/cash.
| Effective | PARTIAL | `IMMATURE_BATCH` until 63 d and 90% weight on non-live outlets; grade multiplier from state; dressing inconsistent (B-F01).
| Observable | PASS | Days/kg remaining, grade, late-sale flag, payout basis.
| Settled / durable | PASS | Cash once; book value derecognized.
| Repeatable | PASS | Further batches.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Maturity | non-live sale | broiler | `livestockSaleGate` | `IMMATURE_BATCH` with days and kg remaining | n/a | age/weight | gate data | none | `livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Readiness class | `get_cull_quote`/status | broiler | `cullClassForHerd` | ready at >= 85% market weight and not sick | n/a | herd weight/health | reason | n/a | `livestock-cohorts.ts#cullClassForHerd` | source-verified |
| Withdrawal | any sale | broiler | unified gate | refuse | n/a | treatment ticks | cause | none | `livestock-health.ts#withdrawalTicksRemaining` | source-verified |
| Late sale | non-live sale | broiler | `applyLateSaleDiscountCents` | bounded haircut | n/a | flag | late flag | lower settlement | `livestock-processing.ts#applyLateSaleDiscountCents` | source-verified |
| Settlement | markets / process | outlets | `postLedgerEntry` / `recordSale` | cash and sales | n/a | ledger | receipt | once | `ledger.ts#postLedgerEntry` | source-verified |

## Findings in this stage

- **B-F01 (High, primary stage 8)** - the two outlets disagree on the live-to-carcass weight basis, so "price by quality" is not one settled truth across outlets. See [findings-and-fixes.md](findings-and-fixes.md#b-f01).

## Positive Evidence

- Too-early sale is refused on the processing path with an actionable `IMMATURE_BATCH` (days and kg remaining), not a generic error.
- Too-late sale is priced: `lateSaleFeedWaste` drives the shared discount.
- A caller cannot override weight, grade or price; the grade is recomputed from persisted herd state.

## Negative evidence / gaps

- Live-head sale deliberately bypasses maturity (`allowImmatureLiveSale: true`) and settles the lighter animals' live value; this is documented behavior, not a bypass of disease/withdrawal gates.
- Outlet weight basis differs (B-F01).

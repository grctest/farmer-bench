# Stage 8 — Profit

**Question:** Can a 305-day lactation with dry-off, a calf-to-finish cycle or a replacement path pay back inside 365 days after feed, vet, manure, processing and financing costs, with reconciled cash/receivables herd value/NAV and a repeatable cycle?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| 305-day dry-off rule is live | `src/farmbench/engine/dairy-operations.ts#shouldDryOff` line 539; consumed at `livestock-tick.ts:855` | source-verified arithmetic | Pass |
| Gestation window fits 365 days | `BREEDING_WINDOWS`/`advanceGestation` (`livestock-breeding.ts:36,61`) | source-verified arithmetic | Pass |
| Balanced ledger and cash recomputation | `engine/ledger.ts#postLedgerEntry` line 141, `#assertLedgerBalanced` line 223 | source-verified | Pass |
| NAV buckets include herd, inventory, receivables, debt | `engine/scoring.ts#computeNav` line 757, `#scoreFarmRun` line 968 | source-verified | Pass |
| State invariants at commit | `engine/state/invariants.ts#assertStateInvariants` line 104; manure invariants | source-verified | Pass |
| Cattle-only seed-specific payback | Not probed; no persona margin published | not re-probed | Open |

## Trace

- **Inputs:** purchase price, feed/forage/minerals, vet and health programmes, cooler/tank capital, manure fees/penalties, processing/auction fees, financing.
- **Settlement:** milk product sales, calf/cull/carcass lot sales, processor receivables; all balanced postings through `postLedgerEntry`.
- **Persistence:** `state.livestock`, `state.inventory`, `state.finance`, `state.ledger`, `state.manure`.
- **Invariants:** general, livestock, manure and greenhouse invariants run at commit boundaries (source-verified; not runtime-observed).
- **Scoring:** `scoreFarmRun` includes herd value, inventory, receivables and debt; environmental-quality adjustment (`environmentalQualityBreakdown`) can add or write down NAV from manure/soil state.
- **Repeatability:** a second cycle is structurally supported (gestation + lactation fit the horizon; batches are bounded); no terminal-state probe run.

## What works

No structural blocker prevents a dairy or beef cycle from fitting one 365-day horizon. All economic outcomes have engine-owned authorities and balanced postings, so a profitable cattle-only season is at least *possible* in the model's shape.

## What is broken or missing

**Economic viability is unverified.** The published reference uses a mixed crop-and-layer script and is unprofitable on seed 1 (committed artifact); it says nothing about cattle-only margins. Cooler/tank capital and embryo-transfer cost create large fixed charges whose payback is not published. No dispatcher probe was run, so no positive cattle-only NAV reconciliation is claimed.

## Fix

Add a seed-1 dairy-only and beef-only driver with asserted positive NAV deltas, or publish catalog-derived margin bands in `get_profit_levers` labelled as estimates.

## Regression scenarios

- **Positive:** a 305-day lactation with one dry-off and a calf sale ends day 365 with a balanced ledger, receipts posted once and NAV including herd value.
- **Negative:** a herd with no cooler service shows tank dump share and a lower milk grade at settlement, with no phantom premium cash.

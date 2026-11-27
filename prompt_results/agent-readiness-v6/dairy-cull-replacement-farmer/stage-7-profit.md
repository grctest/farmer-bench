# Stage 7 — Profit (not verifiable)

Cost/revenue seams exist, but no authorized disciplined-vs-overholding-vs-overpaying 365-day comparison was run.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | cull quote, processing fees, purchase price |
| Reachable | Partial | source-verified | replacement pressure advisory (DC-02) |
| Executed | Pass | source-verified | buy/cull/sell handlers and Night settlement |
| Effective | Partial | source-verified | caller-chosen lactation inflates replacement production at flat price (DC-01) |
| Observable | Pass | source-verified | cull/empty-stall/slot readouts |
| Settled | Pass | source-verified | cash/ledger/inventory/NAV via `scoreFarmRun` |
| Repeatable | Not verifiable | — | no 365-day run; committed reference seeds 1–3 unprofitable (committed-artifact) |

## Trace

Turnover economics require balancing milk from productive head against purchase price, cull receipts, processing fees/commissions and empty-stall time. Source-derived costs: fixed catalog price per head (default 10,000c), auction spread 0.16, processor capacity 500 head/day default. `buyLivestock` can set a mid-lactation replacement at no extra cost, so a naive comparison would overstate turnover value.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Price/fees source-verified | source-verified | `registry-livestock-sales.ts:1568-1576`; `livestock-processing.ts:36,45` |
| No counterfactual | — | no probe; `README.md:3` committed-artifact |

Finding: DC-03. No **runtime-probed** claim.

# Stage 04 — Nightly life and deadlines

Verify due-collection Night path and deadline disclosure. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Night collection | marketing-contracts.ts `settleDueCollections` | source-verified | live |
| Delivery-miss penalty | market-system.ts:721 | source-verified | live |
| Deadline wall | finance.ts:220 skips `deliveryYearIndex !== clock.yearIndex` | source-verified | FWD-03 |

## End-to-end trace

- **Exposed**: Night system + obligations tool
- **Reachable**: due contracts processed at Night
- **Executed**: collection and penalty mutate state
- **Effective**: cash/receivables posted
- **Observable**: cross-year delivery invisible until rollover (FWD-03)
- **Settled / durable**: ledger once
- **Repeatable**: appeal path recoverable

## Verdict

Partially functional. Finding: FWD-03 (Medium, open).

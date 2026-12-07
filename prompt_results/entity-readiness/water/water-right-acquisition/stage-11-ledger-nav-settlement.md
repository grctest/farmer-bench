# Stage 11 — Ledger, NAV and settlement

**Verdict: Partially functional.** Posting is once-only and integer; NAV is flat and the allocation reset distorts the season.

## Evidence matrix

| Path | Posting | Symbol (file:line) | Evidence |
|---|---|---|---|
| Buy right | debit `land`, credit `cash`, cash once | `tools/registry/water.ts:389-406` | source-verified |
| Irrigation | debit `utilities`, credit `cash` once if cost>0 | `engine/water-rights.ts:1929-1946` | source-verified |
| Denied | no ledger | `engine/water-rights.ts:1616-1720` | source-verified |
| Burst | Night once; repair clears | `engine/agronomy-charges.ts:44`; `tools/registry/infrastructure.ts:634` | source-verified |
| Winterisation | 6,000¢ once | `tools/registry-work-orders.ts:2362` | source-verified |
| Water ops | `pay` helper | `engine/water-operations.ts:299` | source-verified |
| NAV | `acres × 1,000¢` | `engine/scoring.ts:243` | source-verified |

## Trace

Every successful action posts one balanced entry and decrements cash by the same integer amount; refusals leave both untouched. The NAV contribution does not reflect the limit, capacity or expiry of the right.

## Findings

- **WA-07 (Low):** NAV ignores source, limit and expiry.
- **WA-02 (High, upstream):** the same-year reset distorts reconciliation despite correct individual postings.

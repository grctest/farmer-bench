# Stage 11 — Ledger, NAV and settlement

**Verdict: Partially functional.** Integer, once-only posting and no-cash-on-denial hold; NAV is flat and the allocation reset distorts scheduling.

## Evidence matrix

| Path | Posting | Symbol (file:line) | Evidence |
|---|---|---|---|
| Buy right | debit `land`, credit `cash`, once | `tools/registry/water.ts:389-406` | source-verified |
| Irrigation | debit `utilities`, credit `cash` once if cost>0 | `engine/water-rights.ts:1929-1946` | source-verified |
| Denied | no ledger | `engine/water-rights.ts:1616-1720` | source-verified |
| Burst | Night once; repair clears | `engine/agronomy-charges.ts:44`; `tools/registry/infrastructure.ts:634` | source-verified |
| Winterisation | 6,000¢ once | `tools/registry-work-orders.ts:2362` | source-verified |
| Water ops | `pay` helper | `engine/water-operations.ts:299` | source-verified |
| NAV | `acres × 1,000¢` | `engine/scoring.ts:243` | source-verified |

## Trace

Each successful action posts one balanced entry and decrements cash by the same integer cents; refusals leave both untouched. The right contributes a flat per-acre residual to NAV.

## Findings

- **WI-09 (Low):** NAV ignores source, limit and expiry.
- **WI-03 (High, upstream):** the same-year reset distorts the season even though each posting is once-only.

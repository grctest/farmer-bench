# Stage 11 — Ledger, NAV and settlement

**Verdict: Partially functional.** Integer, once-only posting and no-cash-on-denial hold; NAV understates the right.

## Evidence matrix

| Path | Posting | Symbol (file:line) | Evidence |
|---|---|---|---|
| Buy right | debit `land`, credit `cash`, cash once | `tools/registry/water.ts:389-406` | source-verified |
| Irrigation | debit `utilities`, credit `cash` once if cost > 0 | `engine/water-rights.ts:1929-1946` | source-verified |
| Denied | no ledger on burst/no-right/zero depth | `engine/water-rights.ts:1616-1720` | source-verified |
| Volumes/cents | integer-safe ML and cents | `engine/water-rights.ts:1770`, `:800` | source-verified |
| Burst | Night posts once; repair clears | `engine/agronomy-charges.ts:44`; `tools/registry/infrastructure.ts:634` | source-verified |
| Winterisation | 6,000¢ once | `tools/registry-work-orders.ts:2362` | source-verified |
| Water ops | `pay` helper | `engine/water-operations.ts:299` | source-verified |
| NAV | `acres × 1,000¢` flat | `engine/scoring.ts:243` | source-verified |

## Trace

Each successful path posts one balanced entry and decrements cash by the same integer amount; refusals leave both untouched. The right's NAV residual ignores limit, flow, tariff and expiry.

## Findings

- **RS-09 (Low):** NAV ignores source, limit and expiry.
- **RS-03 (High, upstream):** the allocation reset distorts any season reconciliation despite correct per-posting accounting.

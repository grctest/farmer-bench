# Stage 11 — Ledger, NAV and settlement

**Verdict: Partially functional.** Posting is once-only and integer-cents, and denied irrigation posts no cash; NAV understates the right.

## Evidence matrix

| Path | Posting | Symbol (file:line) | Evidence |
|---|---|---|---|
| Buy right | debit `land`, credit `cash`; cash decremented once | `tools/registry/water.ts:389-406` | source-verified |
| Irrigate completion | debit `utilities`, credit `cash` by `costCents`; only when `costCents > 0` | `engine/water-rights.ts:1929-1946` | source-verified |
| Denied irrigation | burst/no-right/zero-depth return without ledger | `engine/water-rights.ts:1616-1720` | source-verified |
| Integer quantities | `volumeMl` from integer-safe litres, `costCents` safe integer | `engine/water-rights.ts:1770`, `:800` | source-verified |
| Burst repair | Night posts once; repair tool clears only | `engine/agronomy-charges.ts:44-63`; `tools/registry/infrastructure.ts:634-680` | source-verified |
| Winterisation | 6,000¢ posted once by the work-order tool | `tools/registry-work-orders.ts:2340-2398` | source-verified |
| Water ops | frost/trough/pivot/heater charges via `pay` | `engine/water-operations.ts:299` | source-verified |
| NAV | `acres × 1,000¢` per right, flat | `engine/scoring.ts:243` | source-verified |

## Trace

Each successful action posts exactly one balanced entry and updates `finance.cashCents` from the same amount. A refused action leaves ledger and cash untouched. The right's NAV contribution is a fixed per-acre residual, so it does not reflect the limit, capacity, tariff or remaining term the agent paid for.

## Findings

- **DW-07 (Low):** NAV water-right capital ignores source, limit and expiry.
- **DW-02 (High, upstream):** the allocation reset lets the same purchased right be drawn twice within a year, which distorts any economic reconciliation even though each individual posting is once-only.

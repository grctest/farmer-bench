# Stage 11 — Failure modes and recovery (`strawberry`)

**Verdict: Partially functional.** Most rejections specific; two in-year collisions remain.

## Evidence matrix

| Failure | Class | Source | Behaviour |
|---|---|---|---|
| Existing block / occupied field | S | `perennial-blocks.ts:220–222` | `PRECONDITION_FAILED`; crop stand not rejected (P-05) |
| Insufficient cash | S | `perennial-blocks.ts:224–226`, `:299–301`, `:344–346` | `INSUFFICIENT_FUNDS`, no mutation |
| Out-of-window prune 340–60 / thin 90–150 | S | `perennial-blocks.ts:289–291`, `:334–336` | `PRECONDITION_FAILED` + window |
| Repeated yearly work | S | `perennial-blocks.ts:292–294`, `:337–339` | `PRECONDITION_FAILED` |
| `NOT_BEARING` harvest | S | `perennial-blocks.ts:449–450` | impossible for a 1-year block in establishment year; still enforced |
| Low grade | S | `perennial-blocks.ts:467–477` | sample at 0.65× |
| Lien-blocked sale | S | `perennial-blocks.ts:536–539` | `SALE_REQUIRES_LIEN_RELEASE` (sale fails anyway, P-01) |
| Stale structure | S | `perennial-blocks.ts:619–621` | filtered; repeat `NO_PERENNIAL_BLOCK` |
| Advisory record → harvest | S | `perennial-blocks.ts:414`, `:451` | `ALREADY_HARVESTED` (P-02) |
| Re-establish same year → harvest | S | `perennial-blocks.ts:480`; `invariants.ts:1014` | duplicate lot id (P-03) |

## Trace

Nine tools → handler returns original state on engine failure → no ledger/lot mutation → `invokeTool` classification (`dispatcher.ts:1412–1429`) → alerts/windows guide retry → no work-order recovery (P-07) → invariants hold except P-03. Advisory collision not recoverable in-year; this is especially material for strawberry because its only harvest window is the current year.

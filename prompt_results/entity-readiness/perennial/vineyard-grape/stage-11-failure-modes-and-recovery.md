# Stage 11 — Failure modes and recovery (`grape`)

**Verdict: Partially functional.** Rejections are mostly specific and non-destructive; two in-year collisions remain.

## Evidence matrix

| Failure | Class | Source | Behaviour |
|---|---|---|---|
| Existing block / non-empty field | S | `perennial-blocks.ts:220–222` | `PRECONDITION_FAILED`; planted field not rejected (P-05) |
| Insufficient cash | S | `perennial-blocks.ts:224–226`, `:299–301`, `:344–346` | `INSUFFICIENT_FUNDS`, no mutation |
| Out-of-window prune (345–60) / thin (110–170) | S | `perennial-blocks.ts:289–291`, `:334–336` | `PRECONDITION_FAILED` + window data |
| Repeated yearly work | S | `perennial-blocks.ts:292–294`, `:337–339` | `PRECONDITION_FAILED` |
| `NOT_BEARING` harvest | S | `perennial-blocks.ts:449–450` | original state |
| Low grade | S | `perennial-blocks.ts:467–477` | sample lot at 0.65×, no mint |
| Lien-blocked sale | S | `perennial-blocks.ts:536–539` | `SALE_REQUIRES_LIEN_RELEASE` (but sale fails anyway, P-01) |
| Stale structure after removal | S | `perennial-blocks.ts:619–621` | filtered; repeat returns `NO_PERENNIAL_BLOCK` |
| Advisory record then harvest | S | `perennial-blocks.ts:414`, `:451` | `ALREADY_HARVESTED` (P-02) |
| Re-establish same year then harvest | S | `perennial-blocks.ts:480`; `invariants.ts:1014` | duplicate lot id (P-03) |

## Trace

All nine tools → handler returns original state on engine failure → no ledger/lot mutation on failure → `invokeTool` classifies thrown errors (`dispatcher.ts:1412–1429`) → alerts and `careWindowData` tell the agent when to retry → no work-order recovery path (P-07) → invariants hold except P-03. Guard paths are retryable by day; the advisory/harvest collision is not recoverable in-year.

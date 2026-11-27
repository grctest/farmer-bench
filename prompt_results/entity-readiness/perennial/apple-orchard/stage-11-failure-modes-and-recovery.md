# Stage 11 — Failure modes and recovery (`apple`)

**Stage verdict: Partially functional.** Most rejections are specific and non-destructive; two collisions are not recoverable within a year.

## Evidence matrix

| Failure | Class | Source symbol / location | Behaviour |
|---|---|---|---|
| Non-empty field (existing block) | S | `src/farmbench/engine/perennial-blocks.ts:220–222` | `PRECONDITION_FAILED`; also planted field not rejected (P-05) |
| Insufficient cash | S | `src/farmbench/engine/perennial-blocks.ts:224–226`, `:299–301`, `:344–346` | `INSUFFICIENT_FUNDS`, state unchanged |
| Out-of-window prune/thin | S | `src/farmbench/engine/perennial-blocks.ts:289–291`, `:334–336` | `PRECONDITION_FAILED` + `expectedWindow`, `nextOpenDay` |
| Repeated work in one year | S | `src/farmbench/engine/perennial-blocks.ts:292–294`, `:337–339` | `PRECONDITION_FAILED`, state unchanged |
| `NOT_BEARING` harvest | S | `src/farmbench/engine/perennial-blocks.ts:449–450` | original state, specific code |
| Low grade | S | `src/farmbench/engine/perennial-blocks.ts:467–477` | sample lot at 0.65×, no cash mint |
| Lien-blocked sale | S | `src/farmbench/engine/perennial-blocks.ts:536–539` | `SALE_REQUIRES_LIEN_RELEASE`; no mutation — but sale also fails when unliened (P-01) |
| Stale structure after removal | S | `src/farmbench/engine/perennial-blocks.ts:619–621` | structure filtered; repeated removal returns `NO_PERENNIAL_BLOCK` |
| Advisory record then harvest same year | S | `src/farmbench/engine/perennial-blocks.ts:414`, `:451` | `ALREADY_HARVESTED` — not recoverable in-year (P-02) |
| Remove/re-establish/harvest same year | S | `src/farmbench/engine/perennial-blocks.ts:480`, `invariants.ts:1014` | duplicate lot id → invariant failure next tick (P-03) |

## Full trace

- **Tool/action** — all nine perennial tools; rejection envelopes are produced by `invokeTool` (`dispatcher.ts:1412–1429`) or by the handler returning the original state.
- **Registration/availability** — unchanged across stages; guard paths do not require extra tools.
- **Handler** — every engine failure returns `{ok:false, code}`; handlers echo `fieldId`/`cropId` and, for care, window data, so the rejection is actionable.
- **Engine mutation** — failed actions never post a ledger entry or mint a lot; the only mutations are on the success branch of `establishBlock`, `applyBlockWork`, `harvestBlock`, `sellPerennialFruitLot` and `removeBlock`.
- **Scheduler/Night** — no queued recovery path; failures are retry-by-day rather than work-order activation (P-07).
- **Observation** — `careWindowData` and alerts tell the agent when to retry; `lienSaleGuard` callers elsewhere name `release_lien`, but `sellPerennialFruitLot` returns only the bare code (`perennial-blocks.ts:538`).
- **Ledger/NAV** — no failed-action cash movement; the sale defect fails before posting.
- **Invariants** — hold on every non-destructive rejection; P-03 is the one path that corrupts a later tick.

Guard-path coverage is good except for advisory/harvest collision, duplicate lot identity and the missing planted-field precondition.

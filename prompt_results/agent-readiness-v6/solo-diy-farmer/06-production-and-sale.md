# 6 Production and sale — solo (generic crop/livestock paths)

Evidence: source-verified gates; no persona production run executed (runtime not probed). Scope: whichever crop/herd the owner runs; no-hire constraint only.

| Step | Exact source | Gate/settlement |
|---|---|---|
| Field work → completion | `createOperationWorkOrder` / scheduler `advanceWorkOrder`/`completeWorkOrder` (`scheduler/work-orders.ts`, lat `scheduler#Work orders`); zone commits idempotent (`zone-commit.ts`) | Machine capability verdict shared by tool + scheduler (lat `scheduler#Activation parity`) |
| Sale entry | `sell_product` `tools/registry/markets.ts:728` (caller prices ignored, description `:733`) | Livestock branch → `sellLivestockProduct` (`registry-livestock-sales.ts`); crop branch redirects to crop-sale tools with `NO_SUCH_LOT`/`VALIDATION_ERROR` (`markets.ts:793-803`); honey branch additionally `apiarySaleBlocked` (`:804-818`) |
| Sale gates (all outlets) | lien guard `lienSaleGuard` (`:819`), contract review block (`:830`), lot food-safety holds (lat `community-welfare#Food-bank…` shared outlet gate) | Rejections non-destructive (state returned unchanged in handler returns traced) |
| Ledger/NAV | `ledger.ts#postLedgerEntry:147` balanced-only; `accountBalanceCents` recomputes cash; `scoring.ts#scoreFarmRun:1033` terminal NAV incl. inventory/cash/debt | Sale posts once per handler call; dispatcher idempotency key (tool+args+phase+round+callId) prevents exact replay (lat `tools#Dispatcher sessions`) |
| Invariants | `state/invariants.ts#assertStateInvariants:118` run by dispatcher on every commit (`dispatcher.ts:1673-1675`) and Night close | Cross-tick durability source-supported |

Gaps for solo verdict: (1) No evidence in this audit that a *solo-feasible* crop/herd mix reaches a sellable lot within owner hours at seed 1 — that is stage 7 economics, not a gate failure. (2) `sell_product` honey-withdrawal hint `enablingTool:'extract_honey'` (`markets.ts:815`) names no registered tool (grep: no such registration) — dead hint, counted under honey audit HNY-V6-04; for a solo apiary it misdirects recovery. Stage verdict: **Partial** (mechanism source-live, persona throughput/profit unproven).

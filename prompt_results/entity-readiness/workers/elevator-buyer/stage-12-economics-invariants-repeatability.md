# Stage 12 — Economics, invariants and repeatability

## Scope
Reconcile a fixed-seed run through handling, dockage, shrink, grade haircuts, freight and standing effects into `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants`; repeat a second sale cycle; report technical support and economic viability separately.

## Evidence matrix

| Claim | Symbol | Evidence class |
|---|---|---|
| Handling 3c/bu posted once at haul completion | `crop-haul.ts#haulHandlingFeeCents` → `postLedgerEntry` (`storage` debit, `cash` credit) | source-verified |
| Freight posted at haul | `haul_load` → `postLedgerEntry` (`marketing` debit, `cash` credit) | source-verified |
| Settlement posted once | `sellSpotLot` → `postLedgerEntry` (`cash`/`crop_sales`) | source-verified |
| Dockage/shrink/grade printed and applied | `buildSettlementTicket` + `settle_elevator` | source-verified |
| Standing effects applied exactly once | `settledLotPriceCents(counterpartyScore)` | source-verified |
| NAV reads cash | `scoring.ts#scoreFarmRun` → `computeNav` | source-verified |
| Invariants validate settlement + slots | `invariants.ts#assertElevatorSettlements`; `invariants-advanced-systems.ts` (elevatorSlots) | source-verified |
| Second cycle durable | standing persists; slots refresh; ticket dedupe | source-verified |
| Economic result re-probed | no runtime run performed | not verified |

## Gate trace

- **Exposed/Reachable:** covered in stages 4–6.
- **Executed:** the full chain is wired: schedule_delivery → haul_load (freight+handling at completion) → settle_elevator (ticket+shrink+dockage+grade+standing).
- **Effective:** each economic variable appears as a named ticket line and matches a ledger posting; a duplicate settlement is blocked.
- **Observable:** `settlementReceiptsCents` in the sales slice; `buyerReputationScore`, `gradeDiscountCents`, `shrinkQuantityBu`, `dryingFeeCents`, `extraDockageCents`.
- **Settled/durable:** invariant checks the settlement record shape and uniqueness; slot invariants check ids/bounds.
- **Repeatable:** a second sale cycle moves standing again and re-derives prices; replay is refused.

## Technical support vs economic viability

- **Technical support:** the full loop is present and reachable in source. One High compliance gap (ELEV-H1) and several Medium/Low items remain.
- **Economic viability:** not verified. No fixed-seed 365-day run was executed. Source-only arithmetic shows the pricing chain is consistent (post-shrink paid bushels × engine price, minus drying/dockage/queue, plus standing multiplier), but this does not establish buyer profitability, terminal state reachability, or harness fault-freedom. `ELEV-H1` is a potential economic exploit path (sell a wet/pledged lot via negotiation).

## Verdict

**Partially functional / not economically verified.** Invariants and repeatability are wired in source; no runtime result claimed.

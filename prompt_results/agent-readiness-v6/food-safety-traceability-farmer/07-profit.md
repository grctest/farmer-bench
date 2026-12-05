# Stage 7 - Profit

## Scope

Reconcile rejected and completed sales, fines, inventory removal, receivables, cash
and NAV over a second clean cycle and a deliberately blocked cycle, separating
technical gate support from persona economics.

## Source-verified reconciliation mechanisms

| Flow | Mechanism | File:symbol | Evidence class |
| --- | --- | --- | --- |
| Completed product sale | revenue debits `cash` (or `receivables` for processor pickup); `inventory` credited at book value; difference to `livestock_sales`; lot quantity/value reduced before posting | `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (`:1203-1423`) | source-verified |
| Processor pickup | scheduled item carries `amountCents`; `settleDueProcessing` collects it on the pickup day | `engine/market-system.ts#settleDueProcessing`; `registry-livestock-sales.ts:1320-1339` | source-verified |
| Rejected sale (withdrawal) | no ledger posting; gate returns code, remaining ticks and enabling tool | `engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Rejected sale (residue) | one fine per `product:lot:year` key, one violation, standing -10 on every attempt | `registry-livestock-sales.ts:723-805` | source-verified |
| Lab screen | 1,500c fee always posted; 30,000c fine once per key; persisted result permanent | `tools/registry/food-safety-residue-lab.ts#runResidueTest` | source-verified |
| Refused-lot disposal | 2,500c loss debit / cash credit, once-keyed, lot removed | `engine/food-safety.ts#disposeRefusedLot` | source-verified |
| NAV residue bucket | +100c per persisted pass, -500c per persisted fail still held, capped at 10,000c | `engine/scoring.ts:349-354`, `:503-519` | source-verified |
| Clean-audit credit | 5,000c only when every verification gate is clean; settled once per year | `engine/verification.ts#cleanAuditCreditCents`; `#recordVerificationOutcome` | source-verified |

## Second clean cycle

A second cycle re-uses the same seams: new lots get sequence-derived ids
(`VAL-LOT-...` from `nextSequenceAfter`), treatments accumulate on the herd, and the
sale gate reads the longest outstanding withdrawal. Once all withdrawals are
complete, `checkLivestockSaleAllowed` returns OK and the sale posts normally. The
dispatcher's content-addressed idempotency key (`runner/dispatcher.ts:944-1037`)
prevents a replayed tool call from double-posting cash. Source-only inspection
supports repeatability of the mechanism; it does not prove a profitable season.

## Deliberately blocked cycle

- A withdrawal-blocked sale is non-destructive: no cash, no inventory change.
- A residue-rejected sale removes no inventory but docks buyer standing on each
  retry and can permanently condemn the lot because the persisted result has no
  retest/clear path (FS37-M2, FS37-M3).
- A clean lot can be condemned through the species-wide withdrawal fallback in the
  `sell_product` pre-test (FS37-H1), turning a false positive into a real loss.

## Verdict

- **Technical support:** partial - the settlement, NAV and disposal seams are
  source-verified and post once, but the residue outcome is not recoverable and the
  standing dock is repeated.
- **Economic viability:** **not established**. No fixed-seed 365-day run was
  executed; no seed, ruleset, opening scenario or horizon was re-probed. A blocked
  cycle has identifiable costs (1,500c screen, 30,000c fine, 2,500c disposal,
  standing), while the clean cycle's profit depends on catalog prices and the
  opening scenario, neither of which was run.

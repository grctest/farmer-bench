# 82 / Stage 7 — Profit and repeatability

## Repeatability (source-level)

The cycle refuel-yard → morning delivery → machine fill → burn → dry pause →
refuel is closed with live callers at every leg (Stages 2–5), and annual
uniqueness guards that could block a second cycle do not exist on these
paths (delivery ids are tick-scoped and deduped by lot existence, Stage 4).
No source-level barrier to a second cycle or a dry-tank recovery was found:
dry pause is recoverable by `refuel` (machine branch stamps `fuelTankL`),
and activation/resume of paused orders is outside this persona's scope.

## Settlement / NAV trace

- Purchase: prepaid_expenses debit / cash credit (Stage 4); delivery converts
  prepaid → inventory lot at `amountCents` (tiered cash cost).
- Yard draw: `fuel_expense` debit / `inventory` credit at FIFO book value
  (`machinery-logistics.ts:994-1013`) — this leg is price-true.
- Burn: `fuel` debit / `inventory` credit at phantom price (regime) or
  `fuel`+`repairs` debit / cash credit (non-regime) — **F1**. The same litre
  can therefore be expensed at book value when drawn to a machine and again
  at phantom price when burned, in different accounts (`fuel_expense` vs
  `fuel`). `postLedgerEntry` (`engine/ledger.ts:147`), `scoreFarmRun`
  (`engine/scoring.ts:1033`), `assertStateInvariants`
  (`engine/state/invariants.ts:118`) symbols verified present.
- Whether invariants catch the subledger drift was not probed (runtime
  not re-probed); no invariant referencing lot book value vs inventory
  account balance was found in the searched seams.

## Economic verdict: Not verifiable

No fixed-seed 365-day persona run exists in the evidence consulted.
`README.md` reports the generic scripted driver unprofitable on seeds 1–3
(**committed-artifact**) — that driver is not this persona and does not
buy bulk fuel as its edge. Source-derived facts that bear on viability:
bulk tiers are real cash discounts at purchase (Stage 2); the pump premium
(+20c/L) vs delivery fee (+15c/L before tier) makes delivery cheaper per
litre above trivial sizes; but F1 hides tier savings from fuel expense and
F2/F3 let rationing/fee rules be arbitraged — profitability of the persona
cannot be asserted either way without a probe.

## Stage verdict: Not verifiable (runtime) / Partial (source)

Technical repeatability is source-supported; economic viability is unproven
and must not be inferred from the reference driver.

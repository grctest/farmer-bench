# Stage 5 — Night reconciliation

**Question:** does the batched finance settlement still leave cash equal to the ledger sum at day close?

**Docs:** `lat.md/finance.md#Night settlement`, `lat.md/finance-night.md#Night finance internals`, `lat.md/simulation.md#Tick ordering`.

## What works

- `src/farmbench/engine/finance-system.ts#createFinanceSystem` is the composer. It runs only when the completed phase is `night` (lines 138–142) and applies the passes in one fixed order (lines 159–192): complaints/lifecycles/structure wear, insurance billing, payroll, insurance settlement, tax audit, lease rent, patronage, theft, grants, inspections, disposal, CRP, machinery lease, property tax, upkeep, status notices, interest accrual, settlement sweeps, consultation/advice/manure/market-rhythm, inventory carry, strip trials, covenants.
- `finance` is a canonical tick slot (`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, line 40) and runs before the `scoring`/`observation` reporting passes.
- **Every direct cash posting in the Night passes mirrors cash.** I checked every `postLedgerEntry`/`postOnceKeyedLedgerEntry`/`payOrAccrue` in `src/farmbench/engine/finance/*.ts` and every one is followed by either an `accountBalanceCents(..., 'cash')` write or a `cashCents` variable assignment; `applyEffects`-based passes mirror cash automatically (`effects.ts` lines 126–141).
- After the whole tick, `runTick` runs `assertSummaryInvariants(current)` unconditionally (`tick.ts` line 109) and the full hub when validation is on (line 117). `facade.endPhase` resolves validation to true on the Night close (`facade.ts` lines 329–335), so both tiers run after the Night settlement.
- The finance composer's own order is documented as hash order, and the code's order matches `lat.md/finance-night.md` (patronage runs before the tax audit only on day 365, lines 155–172).

## What is broken or missing

- **The "Night-only" seam is not a gap in reconciliation.** Mid-day postings are checked by the dispatcher's full hub after every mutating call (`dispatcher.ts` lines 1618–1640), not only at Night. What is Night-only is *settlement* (term-loan service, deferred-payment collection, processing payouts, insurance indemnity, patronage, tax), which is the intended schedule, not an unchecked posting.
- The composer is not the only Night writer: `market-system.ts` settles forward contracts (line 548) and processing receivables (line 550) during the evening close, before the finance slot. The cash invariant still runs at the end of that tick, but the documented "Night finance order" does not include these postings.
- A cash-mirror omission inside a Night pass is caught only after the entire tick, not at the pass. Within one tick, later passes (notably `covenantsNight`, which reads `finance.cashCents` for the payment-failure and negative-cash counters) can make decisions on the stale value before the summary tier throws.

## Evidence

- source-verified: `src/farmbench/engine/finance-system.ts#createFinanceSystem`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/facade.ts#endPhase`; every file under `src/farmbench/engine/finance/`; `src/farmbench/engine/finance/lending-night.ts#covenantsNight`.
- static-chain: evening `end_phase` → `advanceInteractivePhase` → `advanceSessionPhase` → `facade.endPhase` → `runTick` → market `settleDueForwardContracts` → finance composer → `assertSummaryInvariants` + full hub.

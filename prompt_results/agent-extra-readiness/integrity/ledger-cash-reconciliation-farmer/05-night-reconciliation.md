# Stage 5 — Night reconciliation

Question: trace the batched finance settlement and confirm cash still equals the ledger sum at day close.

## What works

- `src/farmbench/engine/finance-system.ts#createFinanceSystem` runs the ordered Night passes (lifecycle, insurance, payroll, tax, obligations, transfers, compliance, lending tail); `src/farmbench/engine/facade.ts#endPhase` validates at Night, so the full hub (including `assertLedger`) runs after the batch (source-verified).
- `assertSummaryInvariants` also runs after every tick, including Night, so cash equality is checked even if full validation were disabled.
- `closePeriod` posts one balanced close entry and leaves the ledger postable after its watermark (`postLedgerEntry` rejects postings at or before `closedAtTick` only).

## What is broken or missing

- Nothing; the Night batch is followed by both tiers of checking.

## Evidence

- Source-verified: `finance-system.ts`; `facade.ts#endPhase`; `ledger.ts#closePeriod`.

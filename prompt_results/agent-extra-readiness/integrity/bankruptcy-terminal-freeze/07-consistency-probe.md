# Stage 7 — Consistency probe

Question: compare snapshot, dispatcher and scoring outcomes; do all three agree?

## What works

- All three call the same function: scoring `scoreFarmRun`/`isBankrupt`, observation `terminalNavCents(state, isBankrupt(state) ? ...)`, dispatcher `invokeToolCore`/`availableTools` via `isBankrupt` and `isTerminatedCallBlocked` (source-verified grep). There is no second bankruptcy rule.
- The finance counters they read (`defaultedLoanId`, `mandatoryPaymentFailure`, `insolventDays`, `negativeCashDays`, `cashCents`, `debtCents`, `operatingLineCents`) are all hub-validated persisted fields.

## What is broken or missing

- Nothing structurally; the single-authority predicate is exactly what the lens asks for.

## Evidence

- Source-verified: `scoring.ts#bankruptcyReason`/`#isBankrupt`; `observe.ts` line ~4399; `dispatcher.ts` lines 1286, 1724; `facade.ts` line 397.

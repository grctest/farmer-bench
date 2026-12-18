# Stage 7 — Reorder probe

**Question:** swap the pass order; does payroll or scoring change incorrectly?

*(Static analysis only; no fixed-seed dispatcher probe was run.)*

## What works (source-verified / committed-artifact)

- **Top-level order is enforced on every tick.** `tick.ts#runTick` (`:83-120`) calls
  `assertSameSystemSet` when `expected` is supplied (`:90-92`, implementation `:127-141`) and always
  calls `validateSystemOrder` (`:93`, implementation `:144-163`), which rejects unknown, duplicate
  and out-of-order system names against `SYSTEM_INDEX` built from `CANONICAL_SYSTEM_ORDER`
  (`:61-63`). The dispatcher (`runner/dispatcher.ts:467`) and facade (`engine/facade.ts:328,340`)
  pass `standardSystemNames(...)` as `expected`, so the public tool surface cannot run a divergent
  set or order.
- **The canonical order is pinned by a committed test.** `tests/unit/engine/tick.test.ts:73-92`
  asserts the exact sixteen-name array, including `labor` before `finance`.
- **Finance subsystem order is fixed in code.** `finance-system.ts#createFinanceSystem:159-192` is a
  straight-line sequence and the file header (`:1-4`) declares it ledger/hash order; the single
  documented day-365 exception (patronage before tax audit, `:155-172`) is explicit.
- **Payroll data flow resists a casual swap.** `failedReviewWithholdingCents(reviewFailedState, …)`
  is computed from the delegation output inside `createLaborSystem` (`labor-system.ts:647-666,
  959-966`); moving `settleWorkerPay` before delegation would require rewriting the data flow, not
  merely moving a line.

## Gaps

- `validateSystemOrder`'s authority is the same mutable `CANONICAL_SYSTEM_ORDER` array it checks.
  Reordering the source array redefines "canonical" and passes at runtime; only the committed test
  catches it. `assertSameSystemSet` checks membership, not order, so it would not catch that edit.
- **Inner night order is unasserted.** `runNightDomainPasses` (`labor-system.ts:519-559`) has no
  ordered constant, assertion or committed test. Swapping `advanceWorkerPerformanceNight` (`:530`)
  before `advanceDelegationNight` (`:528`) would change `lastScoredTaskId`/`incidentCount` and the
  hash with no failing check.
- The owner-only branch passes `isNight` as `delegationAdvanced` (`labor-system.ts:628-634,1174`),
  so its Night chain is not the same order as the hired-labour chain (see stage 2).

## Fix

- Add `NIGHT_DOMAIN_PASS_ORDER` and a test pinning it; derive both branches of
  `createLaborSystem` from the same flag rather than `isNight`; add a metamorphic check that a
  Night tick with an unreviewed critical task yields identical hashes before/after a run on seed 1.

## Evidence

source-verified + committed-artifact. No reorder was executed (operator-forbidden tests).

# Stage 4 — Record-completion guard

## Question

Does the `note: 'credits settled'` completion marker actually block a second payment when both paths touch the same verified record?

## Intended contract (docs)

`lat.md/marketing-channels.md#Ecosystem markets`: credits are a one-time, per-eligibility payment. `lat.md/invariants.md#Invariant hub`: invariants fail fast on invalid state. The audit prompt names the suspected seam explicitly: both paths write `note: 'credits settled'`; confirm the guard prevents a double payment.

## What works

- **Both paths check the marker before posting.** Explicit: `src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool:1436-1438` returns `ALREADY_SETTLED` before any ledger work. Night: `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles:236-240` pushes the id to `expiredEcosystemIds` and returns an expired record without posting.
- **Both paths write the marker after posting.** Explicit `advanced-systems.ts:1474`; Night `financial-lifecycle.ts:277-281`. There is no early-return between the posting and the written marker that could let the second path re-pay.
- **Defence in depth on status.** The Night path sets `status: 'expired'`; the explicit tool requires `status === 'verified'` (`advanced-systems.ts:1433-1435`), so a Night-first ordering also blocks a later explicit payment.
- **Focused probe confirms the guard.** With `ecosystemPrograms` supplied and a verified expired record already carrying `note: 'credits settled'`: `settledEcosystemIds: []`, zero postings, `otherIncomeCredits: 0`, record simply `expired`. With the note absent under the same conditions: one `324000` posting and `ECOSYSTEM_CREDITS_SETTLED`.
- **Explicit re-call is guarded.** Seed-1 probe `settle1 OK 324000` → `settle2 ALREADY_SETTLED`; `other_income` stayed at a single `324000` credit.

## What is broken or missing for an AI agent

- **Zero-value records bypass the marker.** Both paths only write the note when `paymentCents > 0` (`advanced-systems.ts:1454-1456`, `financial-lifecycle.ts:249-282`). A verified record with `creditsIssued: 0` expires with no note in Night; harmless today but the completion contract is value-conditional rather than eligibility-conditional.
- **The guard is a free-form string, not a typed field.** `EcosystemMarketRecordState.note` is a string; any rewrite of a record (e.g. `verify_ecosystem_credits` spreading the record at `advanced-systems.ts:1364-1407`) preserves it by accident rather than by an invariant. There is no `creditsSettledYearIndex` or similar typed completion marker validated by `src/farmbench/engine/state/invariants.ts`.
- **Availability is uneven.** The guard is meaningful only when both paths are wired; stage 3 shows the Night path is dead in standard, so the default season never actually exercises the dual-path guard.

## Fix

1. Replace the string marker with a typed `creditsSettledYearIndex` (or `settlementState: 'unsettled' | 'settled'`) on `EcosystemMarketRecordState`, validate it in `src/farmbench/engine/state/invariants-extra.ts`, and have both paths check/set the same field.
2. Write the completion marker unconditionally for any verified record reaching expiry, even when `paymentCents <= 0`.
3. Add a metamorphic test that calls explicit-then-Night and Night-then-explicit on the same record and asserts one posting and one `other_income` credit in both orders.

## Evidence citations

`src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool:1433-1494`, `#verifyEcosystemTool:1336-1413`; `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles:230-302`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:9-17`; probes `probe-03-explicit.ts`, `probe-04-dual.ts`, `probe-05-lifecycle-guard.ts`.

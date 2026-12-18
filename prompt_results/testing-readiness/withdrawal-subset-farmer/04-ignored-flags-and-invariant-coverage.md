# Surface 4 - ignored flags and invariant coverage

Design: `lat.md/tool-domains.md#Ignored argument policy` - a declared argument must be
honoured, echoed or rejected; `lat.md/invariants.md#Invariant hub` - the hub validates
structure, never repairs state.

## Caller flags

`src/farmbench/engine/livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS` (line 86)
lists `certificateId`, `certificateOnFile`, `clearStandstill`, `standstillCleared`,
`quarantineCleared`, `withdrawalCleared`, `withdrawalComplete`. The
`movementFollowup` handler forwards them so the permit echoes them in `ignoredArgs`
(`registry-livestock-followups.ts:159-168, 236-240`).

Runtime probe: a quarantined herd moved with `certificateOnFile`, `quarantineCleared`,
`withdrawalCleared` and `standstillCleared` was refused with all four names in
`ignoredArgs`. A `manage_livestock` sale carrying an undeclared `withdrawalCleared` was
refused at the schema (`VALIDATION_ERROR: must NOT have additional properties`), which
is stricter than echoing.

## Invariant coverage

`assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:127`) reaches
`assertLedgerBalanced` (line 1234) and the livestock validators. A grep of
`src/farmbench/engine/state` for `withdrawal` finds only:
`realism-contracts.ts:119-120` (the per-animal stamp fields),
`foundation-seams.ts:300-309` (treatment precision fields) and
`invariants-foundation.ts:252-253` (a note-length bound).

So no invariant cross-checks that head removed by a sale or death movement happened
outside an active treatment course. The property rests on the tool-layer gates:
`saleGateForHerd`, the shared livestock sale gate and the processor/milk checks. A
restored or replayed state that removed head under an outstanding course would pass the
hub. This is F20-1 and it is defense-in-depth, not an observed bypass: every live sale
path checked refuses (runtime: treat-then-sell returned `WITHDRAWAL_BLOCKED`).

## Runtime probe (seed 1)

`manage_livestock action:treat` -> `manage_livestock action:sell head:1` ->
`WITHDRAWAL_BLOCKED` with `withdrawalTicksRemaining: 48`, `blockingTreatmentId:
TRT-H-001-0` and a cause view; `get_finance` stayed at 10,000,000c and the session
remained usable.

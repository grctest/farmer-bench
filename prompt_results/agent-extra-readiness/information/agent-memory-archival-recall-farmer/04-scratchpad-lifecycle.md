# Stage 4 — Scratchpad lifecycle

**Question:** does scratchpad clear only at the correct day boundary and get snapshotted when stamped, and does `update_memory` alone not count as reflection?

**Contract:** `lat.md/agent-memory.md#Scratchpad lifecycle` — "`clearScratchpad` returns the state untouched when the scratchpad is empty; otherwise it blanks the string and, when given an archive stamp, snapshots the old text into the `notes` section under entry id `scratchpad` with reason `deleted`. Its caller is `clearRunScratchpad` inside `advanceSessionPhase`, which fires only after the day actually changes and the phase closes without reflection … notably `update_memory` is excluded from `recordReflectionActivity`, so writing a note by itself does not count as reflection."

## What works (source-verified)

- `src/farmbench/engine/memory.ts#clearScratchpad` (lines 646–673): empty scratchpad returns the state untouched (lines 650–652); with an `archivedAt` stamp it archives `{section:'notes', entryId:'scratchpad', value:oldText, reason:'deleted'}` and accumulates overflow (lines 653–672).
- `src/farmbench/runner/phase-advance.ts#clearRunScratchpad` (lines 42–63) passes `{yearIndex, day}` from `run.state.clock`; `#advanceSessionPhase` (lines 109–176) calls it only when `dayChanged && closesWithoutReflection` (lines 118–132), where `closesWithoutReflection` is `end_day` or a night close with both `reflectionRequested` and `reflectionEligible` false (lines 121–125). `persistReflectionResolution` (lines 179–226) clears at the close of a reflection window, which matches "keeps the scratchpad through the night close".
- Reflection exclusion from a note write: `src/farmbench/runner/dispatcher.ts#invokeToolCore` branches `update_memory` to `recordMemoryWriteActivity(session)` (lines 1598–1599) instead of `recordReflectionActivity`. `src/farmbench/runner/reflection.ts#recordMemoryWriteActivity` (lines 176–180) sets eligibility only when the session was created with `memoryWriteCountsAsReflection: true`; `createReflectionTracker` defaults that option off (lines 19–33), and `dispatcher.ts` line 478 only sets it when the operator passes the option. So by default writing a note does not reflect.
- `src/farmbench/runner/reflection.ts#recordReflectionActivity` (lines 119–174) marks reflection on an agent mutation, changed `events`/`workOrders`/`finance.termLoans`/`operatingLineCents`/`defaultedLoanId`/`mandatoryPaymentFailure`/`contracts`/`apiaryContracts`/`obligations`, a new notice id, or a non-routine ledger posting. `createReflectionTracker` uses a `WeakMap` plus a 1,024-entry content cache (lines 41–68) so equal-content state in new objects stays equal without a process-global leak.

## What is broken or missing

- **MEDIUM — a scratchpad overwrite through `applyMemoryPatch` is not archived (silent loss).** `src/farmbench/engine/memory.ts#applyMemoryPatch` line 633 sets `scratchpad: patch.scratchpad ?? memory.scratchpad` with no `appendArchiveEntry` call, while `lat.md/agent-memory.md#Updates and patches` says the patch "archives every previous value it overwrites or deletes". Live caller chain: `update_memory` handler (`src/farmbench/tools/registry/memory.ts` lines 422–509) → `parseMemoryPatch` (line 423) → `applyMemoryPatch(memory, parsed.patch, {yearIndex, day})` (lines 501–504). An agent that overwrites a long scratchpad note loses the old text permanently; only the day-boundary `clearScratchpad` archives. This is the one in-engine silent-loss path the audit is meant to catch.
  - Reachability caveat: today the dispatcher's `update_memory` schema rejects `scratchpad` before the handler runs (see [02-patch-discipline.md](02-patch-discipline.md)), so the bug is latent at the tool surface and would be exposed as soon as the schema is fixed.
- **INFO — `clearScratchpad` without a stamp clears silently.** The public export `src/farmbench/public/engine-core.ts` (line 98) and `public/engine.ts` (line 372) expose `clearScratchpad`; calling it without `archivedAt` drops the text with no archive entry. All in-repo live callers pass a stamp, so this is an external-caller hazard, not a current live path.
- **INFO — `scratchpadRetainChars` partially retains the scratchpad.** `clearRunScratchpad` lines 52–60 can reattach the last N chars after `clearScratchpad` archived the full text; no loss, but the "cleared" contract becomes "truncated" under that operator option.

## How to fix

- In `src/farmbench/engine/memory.ts#applyMemoryPatch`, when `patch.scratchpad !== undefined && patch.scratchpad !== memory.scratchpad`, append an archive entry `{section:'notes', entryId:'scratchpad', value: memory.scratchpad, archivedAt, reason:'overwritten'}` via `archiveValue(...)` before assigning line 633, accumulating overflow exactly as `clearScratchpad` does. Add a comment tying it to the "archives every previous value it overwrites or deletes" contract.
- When fixing the `update_memory` schema, explicitly declare `scratchpad` so the corrected engine path becomes reachable; add a regression assertion that a scratchpad patch archives the prior value (this audit does not run tests, but the fix should be covered upstream).
- For the public `clearScratchpad` export, either require a stamp or document that stamp-less clearing is intentionally non-archiving.

## Evidence

- source-verified: `memory.ts` lines 541–637 (esp. 633), 646–673; `tools/registry/memory.ts` lines 422–509; `runner/phase-advance.ts` lines 42–63, 109–176, 179–226; `runner/reflection.ts` lines 19–33, 41–68, 119–180; `runner/dispatcher.ts` lines 478, 1598–1599; `public/engine-core.ts` line 98, `public/engine.ts` line 372.
- committed-doc: `lat.md/agent-memory.md#Scratchpad lifecycle`, `#Updates and patches`, `lat.md/runner-internals.md#Phase control and reflection`.

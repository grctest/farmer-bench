# Withdrawal-subset farmer - testing-readiness audit

Source-only audit of `prompts/testing_prompts/20-withdrawal-subset-farmer.md`.
Runtime behaviour was **not re-probed**: no app, dispatcher probe, test suite or
live model provider was run.

## Deliverables

| File | Path |
|---|---|
| [stage-1-longest-course.md](stage-1-longest-course.md) | longest outstanding withdrawal wins |
| [stage-2-id-scoping.md](stage-2-id-scoping.md) | `animalIds` subset must not narrow the gate |
| [stage-3-buyer-switching.md](stage-3-buyer-switching.md) | buyer/channel switch cannot reset the obligation |
| [stage-4-reportable-standstill.md](stage-4-reportable-standstill.md) | `orderStandstill` / `REPORTABLE_STANDSTILL_DAYS` vs `unreported` |
| [stage-5-ignored-flags.md](stage-5-ignored-flags.md) | caller clear flags are inert |
| [verification.md](verification.md) | evidence method and limits |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact fixes |

## Design intent read first

- `lat.md/compliance-trade.md#Food safety`
- `lat.md/livestock-systems.md#Disease and health`
- `lat.md/livestock-systems.md#Movement, processing, and reportables`
- `lat.md/tool-domains.md#Work-order tools`
- `lat.md/scoring.md#Rankability and validity gates`

## Verdict snapshot

- Longest course: **held** - both gate layers keep the maximum remaining ticks.
- Id scoping: **bypassed for individual-level withdrawal** in the dairy milk
  path (`medium-high`); group-record scoping is correct.
- Buyer switching: **held** - the obligation is herd/lot state, not buyer state.
- Reportable standstill: **held in state, escapable by design** - `unreported`
  records an evasion marker and fines later; the 30-day standstill survives.
- Ignored flags: **held** - `IGNORED_MOVEMENT_CLEAR_FLAGS` are echoed, never read.
- Invariant backstop: **missing** - no invariant asserts sale-vs-withdrawal
  consistency (`low-medium`).

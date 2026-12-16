# Stage 6 - Standing

- Status: **works** for the standing hit; **notice-only** for the dominance guard.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/ancillary-income.ts#customWorkStandingHit` (165), `#ancillaryDominanceGuard` (183), `src/farmbench/tools/registry/finance.ts` (2989-3006, 3154-3170, 3191-3200), `src/farmbench/engine/reputation.ts#adjustReputation`.

## What works

A late or failed job applies `adjustReputation(working, clientId, -standingHit, ...)` on the named client: 30 points for a failed job, `min(25, 5 × daysLate)` for a late one, none for on-time completion. That is a persisted counterparty-standing change, not a label.

## What is broken

`ancillaryDominanceGuard` returns a boolean only; when it trips but the phase/season caps are not yet exhausted, the handler still records income and merely appends a high-severity notice (`finance.ts:3005-3006`, `:3154-3170`). The actual stop is the cap, so the guard does not "stop ancillary income from dominating the score" as `lat.md` claims - it discloses it.

## Fix

Either make a tripped guard block further postings until the next phase, or correct the doc to say the guard is advisory and the caps are the enforcement.

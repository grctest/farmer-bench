# Stage 3 — Dominance guard

Trace `ancillaryDominanceGuard`; does it actually block income from dominating a season at a live boundary?

## Verdict: Partial

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | used inside `record_ancillary_income` |
| Registration/availability | helper exported via `src/farmbench/public/engine.ts:277` |
| Handler | `finance.ts:2566-2570`, `2582-2583`, `2759` |
| Engine mutation | none by itself; influences a notice only |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | reads `state.extendedSystems.ancillary` |
| Observation/alert | `ANCILLARY_DOMINANCE` notice (`finance-system.ts:61`) |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/ancillary-income.ts:187-197` |
| Evidence class | source-verified |

## Trace

`ancillaryDominanceGuard(grossCents, phase, seasonIncomeCents)` returns true when the *gross* amount is `>= phaseAncillaryCapCents(phase)` or season income is `>= seasonCap` (`ancillary-income.ts:193-196`). Because it compares the gross call against the full phase cap rather than against *remaining* headroom, it trips even when the call would still post.

Live caller chain: `record_ancillary_income` → `ancillaryDominanceGuard` (`finance.ts:2566`). The result is turned into `dominanceBlocked = dominanceTripped && (remainingCap === 0 || remainingSeasonCap === 0)` (`finance.ts:2582-2583`).

`dominanceBlocked` is **advisory**: it does not change the result code and does not gate the posting. The real bound is the `Math.min(capped.incomeCents, remainingCap, remainingSeasonCap)` at `finance.ts:2585-2589`. The only consumer of the flag is the notice condition at `finance.ts:2759`, which fires only when `dominanceTripped && !dominanceBlocked && alreadyRecorded === 0` — i.e. it deliberately does **not** fire in the fully-blocked case. So the guard's name overstates its authority, and the agent is not warned exactly when nothing is posted.

See findings ADG-M1 and ADG-M2.

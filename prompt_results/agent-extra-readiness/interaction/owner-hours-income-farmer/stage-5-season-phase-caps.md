# Stage 5: Season and phase caps

Verify caps truncate income through the documented ledger path and remain
visible to the caller.

**Verdict: Functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | `record_ancillary_income` response `data` |
| Registration/availability | Live |
| Handler | `phaseAncillaryCapCents` (`ancillary-income.ts:45-51`), `cappedAncillaryIncomeCents` (`:71-79`), `seasonAncillaryRemainingCents` (`:36-41`), `ancillaryDominanceGuard` (`:187-197`) |
| Engine mutation | `recordedCents = min(capped, remainingCap, remainingSeasonCap)` (`finance.ts:2584-2590`) |
| Scheduler/Night caller | Not applicable |
| Persisted state/invariants | `extendedSystems.ancillary` tracks season total and per-phase recorded cents (`finance.ts:2776-2785`) |
| Observation/alert | Response publishes `phaseCapCents`, `remainingPhaseCapCents`, `seasonCapCents`, `remainingSeasonCapCents`, `cappedCents`, `dominanceTripped/Blocked`; a dominance notice is emitted (`finance.ts:2758-2775`) |
| Ledger/NAV | A capped job still posts the real cash movement and returns `OK` (`lat.md/enterprise-economics.md#Ancillary income`) |
| Source symbol | `src/farmbench/engine/ancillary-income.ts#cappedAncillaryIncomeCents`, `#seasonAncillaryRemainingCents` |
| Evidence class | source-verified |

## What works

- Phase caps are cumulative within a phase (`alreadyRecorded`, `finance.ts:2571-2589`).
- The season ceiling is `SEASON_ANCILLARY_CAP_CENTS = 4_000_000`
  (`ancillary-income.ts:33`) and is persisted per crop year.
- Cap truncation is visible in the response instead of being a silent failure;
  the real cash movement still posts, so the ledger cannot be rolled back.
- The dominance notice is emitted once per day/phase when the ceiling is reached
  (`finance.ts:2758-2775`).

## What is broken or missing

- The night phase is mapped to `evening` (`finance.ts:2560-2562`); the tool is
  `M/A/E` only, so this branch is unreachable and should be documented as such
  (minor, not counted as a finding).

## Fix

None required.

# Stage 2 - Live arena

Verdict: **Fully functional**.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `createCompetitorArenaState` installs the shared arena at run open | source-verified | `src/farmbench/engine/facade.ts:197-204` (only when `catalog.competitors !== undefined`) |
| The arena system is part of the standard system set | source-verified | `createCompetitorSystem` (`src/farmbench/engine/competitor-arena.ts:172-178`) installed via `src/farmbench/engine/facade.ts:317` and `src/farmbench/runner/dispatcher.ts:425-435`; `createStandardSystems` pushes it (`src/farmbench/engine/systems.ts:210-214`) |
| `advanceCompetitorArenaState` moves on the canonical completed clock, not on a read | source-verified | `competitor-arena.ts:266-334` takes `completedClock`; `get_competitors` never calls it (`advanced-systems.ts:2763-2900`) |
| It is idempotent per day | source-verified | `competitor-arena.ts:276-281` returns unchanged when the arena already updated for that year/day |
| hansen's daily return: 2 bps base (conservative) + 7 bps custom work + 12 bps capacity + jitter in [-2,2] | source-verified | `DAILY_RETURN_BPS` (`:41-47`), `customWorkBps` (`:286-291`, 1,750/5,000 x 20 = 7), `capacityBps` (`:292-296`, min(20, 3+6+3) = 12), `phaseNoise` (`:297-300`) |
| NAV and cash compound and stay non-negative | source-verified | `competitor-arena.ts:304-314`
| An absent arena leaves state unchanged | source-verified | `competitor-arena.ts:274-275`

## Complete trace

- **Public tool/action and schema**: no tool advances the arena; the system tick does. `get_competitors` reads the result.
- **Registration/availability**: system in the standard set (`systems.ts:210-214`).
- **Handler**: none (tick).
- **Engine mutation**: `advanceCompetitorArenaState` updates each NPC's `navCents`, `cashCents`, `lastActionYearIndex/Day`, and refreshes `elevatorSlots`.
- **Scheduler/Night caller**: tick system `competitors` (`createCompetitorSystem`).
- **Persisted state and invariants**: `FarmState.competitors`.
- **Observation/alert**: `get_competitors` rows and `lastUpdateYearIndex/Day` (`advanced-systems.ts:2849-2850`).
- **Ledger/NAV settlement**: the farm's own NAV adjustment is stage 4; the NPC NAV is not posted to the farm ledger.

## Notes

The arena advances exactly once per simulation day because `lastUpdateYearIndex/Day` gate a second system invocation. No finding.

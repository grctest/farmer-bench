# Stage 2 - Live arena

Verdict: **Fully functional**.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| The arena is installed at run open | source-verified | `src/farmbench/engine/facade.ts:197-204` |
| The arena system is in the standard tick set | source-verified | `createCompetitorSystem` (`src/farmbench/engine/competitor-arena.ts:172-178`); `src/farmbench/engine/systems.ts:210-214`; `facade.ts:317`; `src/farmbench/runner/dispatcher.ts:425-435` |
| Advancement uses the completed clock, not a read | source-verified | `advanceCompetitorArenaState` (`competitor-arena.ts:266-334`); `get_competitors` never calls it |
| Once-per-day idempotency | source-verified | `competitor-arena.ts:276-281` |
| prairie's daily return: 5 bps base (aggressive) + 11 bps custom work + 16 bps capacity + jitter [-2,2] | source-verified | `DAILY_RETURN_BPS` (`:41-47`); `customWorkBps` (`:286-291`, 2,750/5,000 x 20 = 11); `capacityBps` (`:292-296`, min(20, 5+9+2) = 16); `phaseNoise` (`:297-300`) |
| NAV/cash stay non-negative | source-verified | `competitor-arena.ts:304-314` |
| An absent arena is a no-op | source-verified | `competitor-arena.ts:274-275` |

## Complete trace

- **Public tool/action**: none advances the arena; the tick does.
- **Registration/availability**: system in the standard set (`systems.ts:210-214`).
- **Handler**: none (tick).
- **Engine mutation**: NAV/cash/last-action update and slot refresh (`competitor-arena.ts:282-332`).
- **Scheduler/Night caller**: `competitors` tick system.
- **Persisted state and invariants**: `FarmState.competitors`.
- **Observation/alert**: rows and update stamps (`advanced-systems.ts:2849-2850`).
- **Ledger/NAV settlement**: farm adjustment is stage 4; NPC NAV is not posted to the farm ledger.

## Notes

No finding.

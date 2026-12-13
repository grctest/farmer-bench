# Stage 2 - Live arena

Verdict: **Fully functional**.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| The arena is installed at run open when the catalog has competitors | source-verified | `src/farmbench/engine/facade.ts:197-204` |
| The arena system is in the standard tick set | source-verified | `createCompetitorSystem` (`src/farmbench/engine/competitor-arena.ts:172-178`); `src/farmbench/engine/systems.ts:210-214`; `src/farmbench/engine/facade.ts:317`; `src/farmbench/runner/dispatcher.ts:425-435` |
| Advancement uses the completed clock, not a read | source-verified | `advanceCompetitorArenaState` (`competitor-arena.ts:266-334`); `get_competitors` never calls it |
| Once-per-day idempotency | source-verified | `competitor-arena.ts:276-281` |
| orchard's daily return: 3 bps base (balanced) + 4 bps custom work + 7 bps capacity + jitter in [-2,2] | source-verified | `DAILY_RETURN_BPS` (`:41-47`), `customWorkBps` (`:286-291`, 1,000/5,000 x 20 = 4), `capacityBps` (`:292-296`, min(20, 2+3+2) = 7), `phaseNoise` (`:297-300`) |
| NAV/cash stay non-negative | source-verified | `competitor-arena.ts:304-314` |
| An absent arena is a no-op | source-verified | `competitor-arena.ts:274-275` |

## Complete trace

- **Public tool/action and schema**: none advances the arena; the tick does (`get_competitors` reads it).
- **Registration/availability**: system in the standard set (`systems.ts:210-214`).
- **Handler**: none (tick).
- **Engine mutation**: NAV/cash/last-action update and slot refresh (`competitor-arena.ts:282-332`).
- **Scheduler/Night caller**: `competitors` tick system.
- **Persisted state and invariants**: `FarmState.competitors`.
- **Observation/alert**: rows and `lastUpdateYearIndex/Day` (`advanced-systems.ts:2849-2850`).
- **Ledger/NAV settlement**: farm adjustment is stage 4; NPC NAV is not posted to the farm ledger.

## Notes

No finding.

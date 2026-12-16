# Stage 2 - Tick

Goal: the arena system advances once per tick with no double booking or negative capacity.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | competitor system wired into the tick/facade | committed-artifact |
| Reachable | pass | present when competitors exist | committed-artifact |
| Executed | pass | `advanceCompetitorArenaState` is deterministic for a given arena and completed clock and a no-op when re-run on the same clock | committed-artifact |
| Effective | pass | base daily returns come from the canonical `DAILY_RETURN_BPS`, price strength clamped [-100, 100], NAV floored at zero | committed-artifact |
| Observable / recoverable | pass | arena summary row | committed-artifact |
| Settled / durable | pass | no double count on replay | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState`, `#DAILY_RETURN_BPS`; runner caller `src/farmbench/runner/competitors.ts#advanceCompetitorArena`.

## Findings

None.

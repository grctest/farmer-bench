# Stage 4: Growth window

120-day growth, mortality/survival, health and season notices advanced by the canonical tick.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `advance_aquaculture_night` (read-only preview) plus the canonical tick. |
| Schema | no args. |
| Registration/availability | `crop-animal-expansion.ts:814`, phase `*`, `readOnly: true`. |
| Handler | preview maps `fishPondStatus`; real advance is `advanceAquacultureNight`. |
| Engine mutation | **only** through `systems.ts:120-130` (`createAquacultureSystem` -> `advanceAquacultureNight`). |
| Scheduler/Night caller | canonical Night tick; `runTick` uses `CANONICAL_SYSTEM_ORDER` (`tick.ts:33`). |
| Persisted state/invariants | growthDays, survivalPct, healthPct, water state; invariants-extra checks growth <= `FISH_GROWTH_DAYS`. |
| Observation/alert | season open/close, harvest-ready, health, oxygen, disease notices (`animal-enterprises.ts:855-863,1092-1098`). |
| Ledger/NAV | mortality disposal cost; pond asset. |
| Source symbol | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` (827); `src/farmbench/engine/systems.ts#createAquacultureSystem` (120). |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: preview only, `previewOnly: true` (`crop-animal-expansion.ts:821-841`).
2. Registration: single.
3. Availability: phase `*`.
4. Handler: does not mutate.
5. Engine mutation: `advanceAquacultureNight` returns early unless phase is `night` and a pond is stocked (`827-838`).
6. Night: exactly one aquaculture system in the standard set.
7. Invariants: growth bounded by 120 days.
8. Observation: notices at season boundaries and alert thresholds.
9. Ledger: disposal charges on mortality.
10. Evidence: source-verified.

The separate night tool **cannot double-advance** a live session: it is read-only and returns the same state.

Growth target is 120 days (`FISH_GROWTH_DAYS=120`), and the season window is days 60-330 (`lifecycle-chains.ts:318-322`), so a normal cycle fits inside one year. Ponds stocked in an earlier year may finish early next year (`pondActionInSeason`, `animal-enterprises.ts:453-463`).

## Verdict

Fully functional in source. Runtime not re-probed.

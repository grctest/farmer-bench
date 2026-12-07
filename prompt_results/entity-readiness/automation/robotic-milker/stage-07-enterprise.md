# Stage 7 - Interaction with the enterprise it serves

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Scoping | `autoMilking` filters `scopedHerds(state, linkedId, herd => herd.speciesId === 'dairy_cow')`; no dairy -> no-op | source-verified |
| Downstream read | `missedMilkings` is consumed by the tick's missed-milking factor (`livestock-tick.ts` passes `missed`), so the reset is read |
| No silent disservice | the note states hands are still required for cups/cleaning and collect is still needed; `labourHoursStillRequiredPerDay = 1.5` is booked | source-verified |
| Control Night | with no asset/no rule the loop records `no_enabled_rule`/advisory and leaves state unchanged | source-verified |

## Findings

None new.

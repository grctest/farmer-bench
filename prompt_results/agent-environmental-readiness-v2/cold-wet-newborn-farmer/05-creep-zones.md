# Stage 5 - Creep zones

## What works (source-verified)

- `assessCreepZone(creepZoneWarmed, pigletsBorn)` returns `CREEP_OK` with no loss when warmed, else `CREEP_CHILLED` losing `max(1, ceil(pigletsBorn * 0.25))` piglets.
- It is applied in the husbandry pass for swine herds that calved this tick or are within 21 days of birth (`creepDue`), and `creepZoneWarmed` is a persisted herd field settable through `manage_livestock action=microclimate` and seeded from housing defaults.
- The welfare score also reads the creep facility (`livestock-welfare.ts` line 136).

## Gaps for an agent

- **Inert for tracked cohorts.** The creep check reads the herd-level boolean and the herd's aggregate piglet count; when the herd runs individual detail, `newbornHeadFor` returns the aggregate newborn figure rather than tracked piglets, so warming the creep does not change any tracked animal's fate (Medium - the prompt's caveat).
- The loss is an all-or-nothing 25% of piglets; a partially warmed zone has no curve (Low).

## Fix

Route creep warmth and the resulting loss through the per-animal detail path (`advanceHerdDetail`), so tracked piglets can die or survive based on creep state, and grade the loss by measured zone temperature rather than a boolean.

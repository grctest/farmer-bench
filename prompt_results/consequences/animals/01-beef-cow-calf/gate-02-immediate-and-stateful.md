# Gate 2 — Immediate and stateful

The first material effect must change persisted reserve, condition, health, care,
colostrum, disease, quarantine or liability state.

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Trigger | Omit feed/water; overstock; skip bedding | `advanceHerdForTick` (`livestock-tick.ts:729`) | source-verified |
| Immediate effect | `feedSufficiency`/`waterSufficiency` from usable reserve + pasture | `herdSufficiency` (`livestock-tick-helpers.ts:319-343`) | source-verified |
| Condition | `conditionOffset` decays toward target from health/hazard | `herdSufficiency` (`livestock-tick-helpers.ts:292-304`) | source-verified |
| Health | `nextHealthPct = health - deficiency*1.5 - hazard` | `livestock-tick-helpers.ts:281-284` | source-verified |
| Care penalty | Bedding staleness + other care penalty per day | `beddingStalenessPenaltyPerDay` (`care.ts:467`), `livestock-tick.ts:571-583` | source-verified |
| Drought water need | ×1.5 | `LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER` (`livestock-reserves.ts:66`) | source-verified |
| Persisted | `healthPct`, `conditionScore`, `tickConditionOffset` | `livestock-tick.ts:1741-1755` | source-verified |

## Verdict

Stateful: immediate changes are persisted on the herd (`healthPct`, `conditionScore`,
`tickConditionOffset`, `waterQuality.frozenFraction`). Fully functional for the
reserve/condition/health leg.

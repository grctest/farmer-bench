# Stage 5 — Stocking

**Persona:** grass renter.
**Evidence parameters:** seed `3` (declared, not executed), ruleset `realism_v1`,
opening `standard`, horizon 365 days / 1,460 ticks.
**Evidence classes used:** source-verified; no runtime probe.

## Scope

Trace animal-unit conversion, aggregate pasture acres, sustainable density,
condition penalty and mortality uplift into the livestock tick; verify
overstocking is enforceable and observable rather than caller-labelled.

## Tool surface and schema

There is no `set_stocking` action. Stocking is derived in the tick and surfaced
through `get_herd_status` (foundation.ts:137), `get_field_status`
(observability.ts:498), `manage_pasture action=status` (field-work.ts:1507),
`check_rotation` (housing.ts:1142) and the observation `tail.stocking` view
(`observe-views.ts#pastureStockingReadouts` 945). The agent controls it via
`assign_pasture` / `manage_pasture action=assign` (acres) and herd purchases, not
by asserting a density. **Source-verified.**

## Trace

| Gate | Evidence | Class | Result |
| --- | --- | --- | --- |
| Exposed | Density has no writable tool; it is state-derived | source-verified | Pass |
| Reachable | `grazeablePastureAcres(state.fields)` is computed from persisted `pastureAcres`/`forageKgHa` | source-verified | Pass with PG-01 |
| Executed | `engine/livestock-tick.ts#advanceHerdForTick` (1310–1340) computes `pastureAcres = grazeablePastureAcres(fields)`, then `stockingDensityAuHa` with `auPerHeadForSpecies(herd.speciesId)`, then `overstockingConditionPenalty` and `overstockingMortalityUplift` | source-verified | Pass with PG-01 |
| Effective | Penalty and uplift feed `herdSufficiency`/`settleMortality`; overstocked herds lose condition and head | source-verified | Pass |
| Observable / recoverable | `observe-views.ts#pastureStockingReadouts` publishes `animalUnits`, `densityAuHa`, `sustainableAuHa`, `conditionPenalty`, `mortalityUplift`, `overstocked`, `basis` and `enablingTool: 'assign_pasture'`; recovery is adding acres or removing head | source-verified | Pass |
| Settled / durable | Condition/head changes persist through `updateLivestock`/`finalizeHerdTick` and are NAV-priced by `scoring.ts#livestockNavValueCents` (via `zone-observability.ts#livestockNavValueCents`) | source-verified | Pass |
| Repeatable / economical | Same state → same density; penalties recompute each tick; no caller label can lower density | source-verified | Pass |

## Evidence matrix

| Material claim | Exact source symbol | Class |
| --- | --- | --- |
| Per-head animal units | `engine/housing-grazing.ts#AU_PER_HEAD_BY_SPECIES` 38–46, `#auPerHeadForSpecies` 49 | source-verified |
| Density formula (AU / ha) | `engine/housing-grazing.ts#stockingDensityAuHa` 142–151 (`head × AU/ha ÷ (acres × 0.404686)`) | source-verified |
| Sustainable AU/ha | `engine/housing-grazing.ts#SUSTAINABLE_AU_PER_HA` 100, `#sustainableAuPerHaForSpecies` 111 | source-verified |
| Condition penalty / mortality uplift | `engine/housing-grazing.ts#overstockingConditionPenalty` 157–171, `#overstockingMortalityUplift` 174–180 | source-verified |
| Grazeable acres aggregate | `engine/housing-grazing.ts#grazeablePastureAcres` 120–139 | source-verified |
| Live tick wiring | `engine/livestock-tick.ts#advanceHerdForTick` 1306–1340 | source-verified |
| Observation | `engine/observe-views.ts#pastureStockingReadouts` 945–991 | source-verified |
| Metamorphic check pins penalties | `validity/metamorphic.ts:162–163, 375–377` over `overstockingConditionPenalty` | source-verified |

## Finding in this stage

### PG-01 (Medium, carried F1) — intake debits fields sequentially but density aggregates all grazeable acres

`engine/livestock-tick-helpers.ts#pastureIntake` (129–168) maps `fields` in array
order and, once `remainingKg <= 1e-9` (line 146), returns every later field
untouched. Its demand is only `(head × dailyFeed × 0.6)/4` (142) and each field
contributes at most 25% of its standing forage (153). Meanwhile the same tick
computes `pastureAcres = grazeablePastureAcres(fields)` (livestock-tick.ts:1310),
which sums **every** field with `pastureAcres > 0 && forageKgHa > 0`
(`housing-grazing.ts#grazeablePastureAcres` 130–138). With two equal fields A and
B and demand met entirely by A, B still contributes its full acres to the
denominator while contributing nothing to this herd's intake, diluting
`stockingDensityAuHa` and suppressing the condition penalty and mortality uplift.
The CHANGELOG (line 143) claims "grazing intake uses every assigned field while
stocking density is measured over the same grazeable acres"; the current
sequential stop contradicts that intent. This is the still-open F1, re-verified
at its current owners (`livestock-tick-helpers.ts#pastureIntake`,
`housing-grazing.ts#grazeablePastureAcres`, `livestock-tick.ts#advanceHerdForTick`).
See [findings-and-fixes.md](findings-and-fixes.md).

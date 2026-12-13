# Findings and fixes - chicken farmer

All findings are **source-verified** against the current tree. No dispatcher probe was run
(runtime not re-probed); the fixed evidence setup would be seed `1`, current ruleset,
"standard diversified farm", 365 days.

Severity scale: Critical (core-loop blocker / state corruption / harness crash / money
mint), High (advertised capability dead, materially misleading, economically exploitable,
major compliance gap), Medium (partial mechanic, hidden state, material agent friction),
Low (localized schema/document/helper drift).

## F-CHK-01 - Forced molt is a pure cost: no lay reset, no boost

- **Severity:** High (advertised capability is net-negative)
- **Location:** `src/farmbench/engine/poultry.ts:587-639` (`startForcedMolt`),
  `:642-655` (`layerLayMultiplier`), `:662-682` (`layerAgeFactor`),
  `:703-708` (0.15 molt multiplier), `:814-863` (`advanceLayerProgramNight` recovery),
  `src/farmbench/tools/registry/poultry.ts:227-243` (tool).
- **Why it matters:** molt charges 2,500c, drops shell quality by 6, multiplies production
  by 0.15 for 45 days, then restores only +4 shell. The age curve is keyed to placement and
  is never reset, so post-molt lay is exactly the pre-molt age curve (slightly worse on
  shell). There is no economic reason to molt; the alert "egg output is suppressed until
  recovery" is the only documented effect and recovery means "back to the declining
  curve".
- **Fix:** persist a molt reset (e.g. `moltLayResetDay`) and have `layerAgeFactor` restart
  from the post-recovery point, or apply a bounded post-molt multiplier > 1. Otherwise
  remove the action and its cost.
- **Regression scenarios:**
  - Positive: after molt recovery a flock's lay multiplier is at least its pre-molt value
    and the molt cost is repaid within the horizon.
  - Negative: a batch already molting cannot molt again; molt without cash returns
    `INSUFFICIENT_FUNDS` and mutates nothing.

## F-CHK-02 - Registering the layer program can only reduce egg output

- **Severity:** High (the opt-in upgrade is economically dominated by the baseline)
- **Location:** `src/farmbench/engine/livestock-tick-helpers.ts:472-560`
  (`productUnitsPerHead` layer branch), `src/farmbench/engine/poultry.ts:685-713`
  (`layerProductionFactor`), `:642-655`.
- **Why it matters:** an unregistered layer herd accrues the catalog 0.85 units/head/day
  unmodified. A registered herd multiplies it by `min(1, layingHead/head) x light x shell x
  age`, whose maximum is about `1 x 1 x 0.96 x 1 = 0.96`. Registration therefore always
  loses at least 4% of production (more as the flock ages or molts) while adding molt costs
  and hatchery overhead. The advertised lifecycle management has no upside.
- **Fix:** rebalance the base curve so the program can exceed the baseline (e.g. lower
  `daily_product_units_per_head` and let the multiplier reach >1 with good light/age), or
  add a program bonus.
- **Regression scenarios:**
  - Positive: a well-managed registered flock out-produces an unregistered flock with the
    same head over 30 days.
  - Negative: a flock with no laying batch produces zero through the program, not the
    baseline.

## F-CHK-03 - `perform_species_chore` bypasses crew capacity while `husbandry_task` binds it

- **Severity:** Medium (two chore surfaces disagree on labor accounting)
- **Location:** `src/farmbench/tools/registry/species-husbandry.ts:43-77`
  (`perform_species_chore`: qualification only) vs
  `src/farmbench/tools/registry/animal-care.ts:424-500` (`husbandry_task`: operator hours,
  daily shift cap, phase crew hours).
- **Why it matters:** with one qualified operator an agent can perform unlimited chores per
  phase (limited only by cash and per-chore de-duplication), while the sibling chore tool
  refuses when crew hours run out. Owner hours are unpriced in `husbandry_task` but still
  occupy a slot; `perform_species_chore` occupies nothing.
- **Fix:** route `perform_species_chore` through the same `bindChoreCapacity` helper, or
  document and test the free-chore exception.
- **Regression scenarios:**
  - Positive: a chore succeeds only while phase crew hours remain.
  - Negative: exhausting crew hours blocks both chore tools equally.

## F-CHK-04 - `manage_poultry status` reports a lay multiplier computed without the clock

- **Severity:** Medium (misleading observability)
- **Location:** `src/farmbench/tools/registry/poultry.ts:265`
  (`layMultiplier: layerLayMultiplier(batch)`), `src/farmbench/engine/poultry.ts:662-672`
  (no clock -> age factor 1).
- **Why it matters:** the status readout shows the mature-age multiplier for a juvenile or
  senescent flock, so an agent cannot use it to decide on placement, molt or culling.
- **Fix:** pass `state.clock` and expose the age factor and shell factor separately.
- **Regression scenarios:**
  - Positive: status matches the multiplier the tick applies on the same day.
  - Negative: a 10-day-old placed cohort reports zero lay.

## F-CHK-05 - The egg "sell" next action names the wrong tool

- **Severity:** Medium (agent follows a dead end)
- **Location:** `src/farmbench/engine/poultry.ts:1121-1129` (`enablingTool:
  'manage_livestock action=sell'`), `src/farmbench/tools/livestock/registry-livestock.ts`
  (`sell: sellLivestock`, live animals only), `src/farmbench/tools/registry/markets.ts:900`
  (`sell_product`).
- **Why it matters:** eggs in inventory cannot be sold with `manage_livestock sell`; the
  guidance sends the agent to the live-animal outlet instead of `sell_product` or a direct
  channel.
- **Fix:** emit `sell_product` (or `get_market_channels`) for the egg-in-store action.
- **Regression scenarios:**
  - Positive: following the action sells the egg lot.
  - Negative: no live animal is sold when the agent intends eggs.

## F-CHK-06 - `manage_poultry place` drops the engine's enabling tool

- **Severity:** Low (recovery hint lost)
- **Location:** `src/farmbench/tools/registry/poultry.ts:184-199`;
  `src/farmbench/engine/poultry.ts:484-494`.
- **Why it matters:** when no coop exists, the engine returns `enablingTool:
  'create_housing'`, but the registry reconstructs `{state, code, data}` and loses it, so the
  failure does not tell the agent how to recover (only the separate alert does).
- **Fix:** spread the engine result (`...result`) into the tool result.

## F-CHK-07 - `collect_eggs` description contradicts the implementation

- **Severity:** Low (documentation drift)
- **Location:** `src/farmbench/tools/registry/species-husbandry.ts:43-77`;
  `src/farmbench/engine/species-husbandry.ts:192-198`, `:380-470`.
- **Why it matters:** the description says "counting only, no saleable lot", but the chore
  books a graded, origin-stamped egg lot that can be sold.
- **Fix:** correct the description.

## F-CHK-08 - Starter water is free while starter feed is charged

- **Severity:** Low (localized pricing inconsistency)
- **Location:** `src/farmbench/tools/livestock/registry-livestock-sales.ts:2040-2062`,
  `:2244-2248`.
- **Why it matters:** `starterWaterL` is written onto the herd but only the feed share enters `totalCostCents`, so the same three-day reserve is priced for feed and unpriced for water.
- **Fix:** charge water at a published basis or document it as free.

## Summary

| ID | Severity | Class |
| --- | --- | --- |
| F-CHK-01 | High | molt is net-negative |
| F-CHK-02 | High | registration can only reduce output |
| F-CHK-03 | Medium | chore labor bypass |
| F-CHK-04 | Medium | status lay multiplier wrong |
| F-CHK-05 | Medium | wrong egg sale enabling tool |
| F-CHK-06 | Low | place drops enabling tool |
| F-CHK-07 | Low | collect_eggs description |
| F-CHK-08 | Low | free starter water |

Counts: Critical 0 · High 2 · Medium 3 · Low 3.

## Technical vs economic result

- **Technical support:** the acquisition, care, production, sale and Night wiring are real and persisted; the main defects are the two economically inverted layer upgrades and two readout/tool-guidance errors.
- **Economic viability:** the catalog-constant enterprise margin is positive for layers (about 1,837c/day per 100 head) and broilers (about 118,530c per 300-head cycle), but no fixed-seed run proves persona profitability, and the opening scenario's fixed obligations are not covered by the narrow lens.

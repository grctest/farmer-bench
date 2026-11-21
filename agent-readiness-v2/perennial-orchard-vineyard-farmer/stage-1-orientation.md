# Stage 1 — Orientation

**Question:** Before any capital is committed, can an agent see that perennial blocks exist, learn bearing age and payback flags, and read care windows — using `get_perennial_status`, `get_field_status` and `get_crop_guide`?

**Answer:** The tools are reachable and accurate *once a block exists*, but the world is empty until then and there is still no pre-commitment disclosure of profiles, bearing ages, costs, windows, or a payback warning in the passive observation surface. The payback flag works, but only after the irreversible capital decision.

## Intended design

`lat.md/crops#Orchard and perennial husbandry` says `PERENNIAL_PROFILES` "publishes apple, grape, peach and cherry dormancy and thinning windows, bearing ages, biennial-bearing strength and costs" and that `get_perennial_status` "reports years-to-bearing and flags blocks whose payback exceeds the 365-day scored horizon." `lat.md/tool-catalog#Crop and animal expansion` registers `perennialBlockToolEntries` as exposing orchard establishment, pruning, thinning and status. The 365-day horizon that drives the flag is fixed by `src/farmbench/core/calendar.ts:4` (`DAYS_PER_CROP_YEAR = 365`) and `src/farmbench/season/manager.ts:8` (`SEASON_HORIZON_DAYS`).

## What works now

- All three read tools are registered and callable on day 1. `get_perennial_status` is phase `*` and `readOnly` (`src/farmbench/tools/registry/perennial-blocks.ts:162-170`); there is no `available` predicate hiding any perennial tool. Probe: `get_perennial_status`, `get_crop_guide {crop:'apple'}`, `get_field_status {fieldId:'F-001'}` all returned `OK` on day 1.
- **After** a block exists the status tool is correct. Probe after a day-9 apple establishment: `yearsToBearing:3`, `paybackBeyondHorizon:true`, `warning:"Not bearing for 3 more year(s); a new block cannot repay within the 365-day scored year."`, `alerts:2`, plus a top-level `horizonWarning`. The projection is computed at `src/farmbench/tools/registry/perennial-blocks.ts:182-211`.
- Care alerts are pushed into the per-round observation by `perennialBlockAlerts` (`src/farmbench/engine/observe.ts:687`, source `src/farmbench/engine/perennial-blocks.ts:534-567`), so an agent sees "needs dormant pruning"/"needs fruit thinning" without a dedicated call.
- **Fixed since v1 (partial):** a `perennial` profit lever now names `establish_perennial_block` with `requires: 'capital + field'` in `src/farmbench/engine/profit-opportunities.ts:52-57`, so `get_profit_levers` (probe-confirmed) and observation `opportunities` surface the enterprise. This closes part of v1 F4.

## What is broken or missing now

1. **No pre-commitment information (still-open).** With no block, `get_perennial_status` returns exactly `{"blocks":[],"alerts":0,"horizonWarning":null}`; its whole payload is derived from `state.fields.filter(f => f.perennialBlock !== undefined)` (`src/farmbench/tools/registry/perennial-blocks.ts:172-201`). `PERENNIAL_PROFILES` and `TRAINING_SYSTEMS` are code-only (`src/farmbench/engine/perennial-blocks.ts:16-89`) — no catalog JSON, no read tool. A fresh agent cannot learn bearing ages (3–5) or costs (60,000,000–88,000,000¢) before committing capital. The prompt's orientation question is answered **no**.

2. **`get_crop_guide` still has no orchard content (still-open).** Probe with `{crop:'apple'}` returned `gddTarget:null` and the generic corn-shaped bulletin (planted/emergence/vegetative/flowering/grain_fill/mature). It never mentions dormancy days, thinning windows, bearing age, or training systems. The handler is keyed to `ZONE_GDD_TARGETS` in `src/farmbench/tools/registry/observability.ts#getCropGuide`.

3. **The payback warning does not reach the agent passively (still-open).** `paybackBeyondHorizon` / `horizonWarning` appear only in the `get_perennial_status` result. A grep of `src/farmbench/engine/observe.ts#buildObservation` finds no payback projection — only the care alerts. The agent must proactively call the read tool *after* establishing.

4. **The flag is still computed from bearing age alone (still-open).** `beyondHorizon = yearsToBearing > 0` where `yearsToBearing = bearingAgeYears − ageYears` (`src/farmbench/tools/registry/perennial-blocks.ts:182-188`). It never consults establishment cost, realizable lot value, or NAV. Since the block's own harvest lot cannot be sold (see [stage-5](stage-5-monetization.md)), the honest statement is stronger than "exceeds horizon" — but the flag itself is directionally correct for the persona.

5. **Field status gives no orchard hint (still-open).** `get_field_status` reports soil/water/crop/zone data only (probe); the only field-level orchard fact is inside `get_perennial_status`.

## Exact fixes

- Add a read-only `get_perennial_profiles` tool (phase `*`) publishing every `PERENNIAL_PROFILES` entry — bearing age, dormancy/thin windows, costs, target load, biennial strength, yield/price bands — plus the `TRAINING_SYSTEMS` list. Source: `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `#TRAINING_SYSTEMS`; register next to order 150.8 in `src/farmbench/tools/registry/perennial-blocks.ts`.
- Teach `getCropGuide` (`src/farmbench/tools/registry/observability.ts#getCropGuide`) to return a perennial bulletin for orchard ids instead of `gddTarget:null`.
- Add a compact `perennial` view and a `paybackBeyondHorizon` alert to `src/farmbench/engine/observe.ts#buildObservation`, sourced from the same status projection, so the warning arrives in the day briefing before commitment.
- Replace the bearing-age-only predicate with a `costVsRealizableValue` calculation once the sale seam (stage 5) lands.

**Severity:** High — the decision is irreversible and the advertised discovery surfaces are silent until after it is made. See [findings-and-fixes.md](findings-and-fixes.md) S-03, B-05.

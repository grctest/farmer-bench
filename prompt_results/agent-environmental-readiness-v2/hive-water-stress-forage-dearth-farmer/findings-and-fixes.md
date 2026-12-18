# Findings and fixes — hive water stress / forage dearth farmer

Lens: a colony's daily water draw and a drought-driven nectar dearth jointly cut honey gain
and colony health. Persona: an AI agent running a fixed-seed 365-day season through the public
tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The post-remediation seams are real and settled: water is debited
from persisted colony state, a dry colony loses nectar and health, dearth responds to drought,
the refill posts cash and is idempotent, and `waterStressed` reaches the observation, the web
desk and honey/colony NAV. Two high-priority calibration seams remain (flat draw, over-priced
refill), plus a measurement/discovery gap: no paired counterfactual lens and no published
documentation of the resource.

Evidence labels used below:
- **source-verified** — read in this checkout and traced to the named file/symbol.
- **committed-artifact** — a committed doc/registry entry inspected here.
- **not re-probed** — runtime/Dispatcher probe deliberately skipped; no tests run.

## Resolved since prior audit

These were broken or absent in the earlier audit cycle and are confirmed working in the current
source (they match the prompt's post-remediation inventory):

- **Reserve consumption** — `src/farmbench/engine/bees.ts#consumeColonyWater` (lines 128–138) is
  called once per colony per tick at `bees.ts:1290`, and its result is written back through
  `updateColony` (`bees.ts:1291–1293`, `bees.ts:438`) and persisted on the apiary entry
  (`bees.ts:1518–1520`). The "displayed but not consumed" seam is gone.
- **Stress factor** — `bees.ts:1303` multiplies nectar flow by `water.nectarFactor` (0.5 when dry)
  and `bees.ts:1339–1343` subtracts `water.healthLoss` (0.5/tick). Both constants are exported
  (`bees.ts:93`, `bees.ts:95`).
- **Enabling water action** — `bees.ts#apiaryAlerts` emits a water notice with
  `enablingTool: 'manage_bees action=water'` (`bees.ts:863–871`); `observe-views.ts:4445–4447`
  adds the same hint; dispatch is live at
  `tools/livestock/registry-livestock-bees.ts:210` (`action === 'water' → manageBeesWater`).
- **Observation helper** — `bees.ts#colonyWaterObservation` (lines 141–150) is published through
  `get_apiary_quality` (`tools/registry/foundation.ts:830,872`), the state-derived apiary view
  (`engine/observe-views.ts:4357,4443–4447`) and `apiaryObservationProjection`
  (`engine/apiary-quality.ts:1272–1274,1305–1308`); the web desk shows it
  (`_astro/src/game/apiary-plan.ts:273–276,381`, `apiary-desk.tsx:145,763`).
- **Costed, idempotent haul** — `bees.ts#colonyWaterHaulCostCents` (159–163, 2 c/L, 300 L cap)
  and `registry-livestock-bees-actions.ts#manageBeesWater` (473, 488–511, 531–540) post a
  balanced `utilities`/`cash` entry behind a `colony-water-haul:<year>:<day>:<colony>:<actionId>`
  once key and derive `finance.cashCents` from the ledger. Repeat under the same id returns
  `ALREADY_APPLIED`; a new id or day is accepted.
- **Drought-driven dearth** — `bees.ts:96` publishes `DROUGHT_DEARTH_SEVERITY = 0.6`; the tick's
  drought severity (`bees.ts:1111–1121`: 0.8 event / 0.6 regime / up to 0.7 dry streak) is
  compared at `bees.ts:1273–1279`, so dearth now follows drought as well as bloom.

## Severity-ranked findings

### F1 [Medium-High] Water draw is flat — no heat, drought or colony-size term

- **Where:** `src/farmbench/engine/bees.ts#consumeColonyWater` (lines 128–138) and
  `bees.ts#COLONY_WATER_L_PER_TICK` (line 89, `1`).
- **Evidence:** source-verified. `drawn = Math.min(Math.max(0, reserve), COLONY_WATER_L_PER_TICK)`
  uses only the reserve; the tick at `bees.ts:1290` passes no weather, drought or population
  input even though `wx`, `droughtSeverity` and `colony.population` are all in scope there.
- **Why it matters:** a 60,000-bee colony in a heat wave draws exactly as much as a 5,000-bee
  colony on a cool day, so the "drought-driven dearth jointly cuts gain and health" lens is only
  half wired: drought cuts nectar through `forageIndex`/dearth, but never raises water demand.
  This is the prompt's stated remaining caveat.
- **Fix:** extend `consumeColonyWater(colony, { tMaxC, droughtSeverity })` to scale litres by
  `population / 10000` and a heat/drought factor (e.g. `1 + max(0, (tMaxC-27)/10) +
  droughtSeverity`), keep it bounded, and pass the tick's `wx.tMaxC` / `droughtSeverity` at
  `bees.ts:1290`. Publish the resulting required litres in `colonyWaterObservation` so the
  agent can plan against it.

### F2 [Medium-High] A near-full tank pays for litres it cannot hold

- **Where:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesWater`
  (cost at line 473, storage clamp at line 525) with
  `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents` (lines 159–163).
- **Evidence:** source-verified. `costCents = colonyWaterHaulCostCents(quantityL)` charges on the
  *requested* litres, while `newWater = Math.min(maxWaterL, (colony.waterL ?? 0) + quantityL)`
  stores only the litres that fit (`maxWaterL = COLONY_WATER_DEFAULT_L * 75 = 300`, line 445).
- **Why it matters:** an agent that tops up a 299 L tank with a 50 L order pays for 50 L and
  stores 1 L. The loss is small per call but repeats every day of a hot dry stretch and is
  invisible in the response (both `costCents` and `newWaterL` are returned but no overfill is
  flagged). This is the prompt's other stated remaining caveat.
- **Fix:** compute `addedL = Math.max(0, Math.min(maxWaterL, current + quantityL) - current)`,
  charge `colonyWaterHaulCostCents(addedL)`, and either reject `quantityL > maxWaterL - current`
  with a `VALIDATION_ERROR` carrying `maxAddL`, or add `addedL`/`overfillL` to the OK `data` so
  the charge is auditable. Keep the once key unchanged.

### F3 [Medium] No paired watered/dry counterfactual proves the profit lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`
  (lines 1613–1624); neighbouring apiary lenses are `winter-colony-survival-farmer` (943–950)
  and `smoke-and-bees-farmer` (951+), with no apiary-water lens.
- **Evidence:** source-verified (registry) + committed-artifact (lens inventory). No
  `apiary_watered`/`apiary_dry` spec exists, and `scenario.ts:790` opens with `apiary: []`, so
  there is no seeded hot-dry, zero-water apiary opening to compare against.
- **Why it matters:** the profit stage is asserted from the mechanics, not measured. An agent or
  reviewer cannot show that a fixed seed produces a real NAV/honey/health delta from watering,
  which is exactly what the prompt asks to demonstrate.
- **Fix:** add a `apiary_watered`/`apiary_dry` lens with a hot-dry opening (drought armed,
  established colonies with `waterL: 0`), a multi-week horizon and a NAV metric that prices
  honey kg, colony `healthPct`/`valueCents` and haul cost; regenerate the reference artifact.

### F4 [Medium] The resource is absent from the agent-facing docs and tool descriptions

- **Where:** `lat.md/livestock.md#Apiary`, `lat.md/enterprise-economics.md#Apiary quality`,
  `lat.md/tool-plumbing.md#Bees and apiary`, and the tool definitions at
  `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` (description line 51) and
  `src/farmbench/tools/registry/foundation.ts:187–194` (`get_apiary_quality` description).
- **Evidence:** committed-artifact + source-verified. The design docs describe colony health,
  ration and honey in detail but never mention a colony water reserve, draw or haul; the
  `manage_bees` description lists "place, split, feed, treat, requeen, harvest honey,
  clean_storage" and omits `water`; `get_apiary_quality`'s description omits water and forage.
  A cross-doc search found no colony-water coverage outside the tests/cache.
- **Why it matters:** an agent planning from the published docs/tool catalog has no reason to
  discover that water is a consumable apiary input until a stress alert fires — by which time
  health and nectar have already been lost.
- **Fix:** add a short "Water and dearth" subsection to `lat.md/livestock.md#Apiary` citing
  `consumeColonyWater`, `COLONY_WATER_*`, `DROUGHT_DEARTH_SEVERITY` and the `water` action; extend
  the `apiary.ts:51` and `foundation.ts:193` descriptions with "water haul (quantityL)" and
  "water reserve / forage-dearth readout".

### F5 [Medium] No natural water source; haul price is a flat constant

- **Where:** `registry-livestock-bees-actions.ts#manageBeesWater` (line 473) and
  `bees.ts#WATER_HAUL_CENTS_PER_L` (line 97, `2`).
- **Evidence:** source-verified. Every litre is hauled at 2 c/L regardless of siting, although
  `observe-views.ts:4346–4355` already derives nearby `water_body` neighbours and
  `apiary-quality.ts#geographyForageFactor` scores site quality.
- **Why it matters:** a `water_point`-quality site gives the agent no refill discount or free
  source, so the geography lever cannot offset water cost.
- **Fix:** gate a free/cheap refill on the persisted geography/neighbour-water basis (e.g. a
  per-day drawn allowance from a nearby water body, haul charged only above it), or parameterise
  `WATER_HAUL_CENTS_PER_L` by `driftGeometry`/geography so proximity is priced.

### F6 [Low–Medium] Orientation cannot tell the agent how much to haul

- **Where:** `bees.ts#colonyWaterObservation` (141–150) and its three publication paths
  (`foundation.ts:871–872`, `observe-views.ts:4443–4444`, `apiary-quality.ts:1305–1308`).
- **Evidence:** source-verified. Only `waterL` and a boolean `waterStressed` (reserve < 1 L) are
  published; `maxWaterL` (300), remaining capacity and days-of-water are not. The dearth floor
  `FORAGE_DEARTH_FLOOR = 0.3` (`apiary-quality.ts:40`) is likewise not a published field — only
  `forageIndex`, `forageDearthTicks` and the projection's `forageDearth` boolean are.
- **Why it matters:** the agent cannot choose a `quantityL` that fills the tank without guessing,
  which directly feeds F2, and cannot see how many days of draw remain before a hot spell ends.
- **Fix:** add `maxWaterL`, `waterCapacityL`, `litresToFull`, `daysOfWater` and `requiredLPerTick`
  to `colonyWaterObservation` and the three projections; publish `forageDearthFloor` alongside
  `forageIndex`.

### F7 [Low] Implicit 4 L reserve on colonies with no recorded water

- **Where:** `bees.ts#COLONY_WATER_DEFAULT_L` (line 91, `4`) used at `bees.ts:129` and
  `bees.ts:145`; `manageBeesCore` `establish` (`registry-livestock-bees.ts:303–310`) creates a
  colony with no `waterL` field; `scenario.ts:790` opens with no colonies.
- **Evidence:** source-verified. A newly established colony silently gets four ticks of water
  without any stocking decision or cost.
- **Why it matters:** the dry and watered arms can be identical for the first day, and an agent
  cannot tell "implicitly half-full" from "actually stocked" in the readout.
- **Fix:** stamp `waterL: 0` at establishment (and in the winter/storage helper's default) so
  the reserve is explicit, or publish `waterLSource: 'implicit-default' | 'recorded'` and require
  a first haul before the colony counts as watered.

### F8 [Low] One-tick stress cliff and undocumented stacking with dearth

- **Where:** `bees.ts#consumeColonyWater` (line 131, `stressed = drawn < COLONY_WATER_L_PER_TICK`)
  and `bees.ts:1328–1344` (dearth debit and water debit applied independently).
- **Evidence:** source-verified. A colony with 0.99 L is unstressed; at 0 L it takes the full
  0.5 health and 0.5 nectar penalty. After 28 dearth ticks it also loses
  `FORAGE_DEARTH_HEALTH_PER_TICK = 0.25 × (1 - bloomMultiplier)` (`apiary-gates.ts:26,29`), so a
  dry dearth day costs both with no published note that they stack.
- **Why it matters:** the gradient the prompt describes ("jointly cut") is a step, not a slope,
  and an agent cannot price the marginal value of a partial refill.
- **Fix:** set `nectarFactor = 1 - (1 - COLONY_WATER_STRESS_NECTAR_FACTOR) * shortfallFraction`
  and scale `healthLoss` by `shortfallFraction = 1 - drawn / requiredL`, and document the
  water+dearth stack in `lat.md/livestock.md#Apiary`.

## Verified working (not findings)

- **source-verified** the colony tick debits the reserve and folds nectar factor and health loss
  into honey gain and colony health (`bees.ts:1290,1303,1339–1343`).
- **source-verified** colony `valueCents` is recomputed from population and health each tick
  (`bees.ts:1550–1556`) and NAV reads it (`scoring.ts:805–806,1032#computeNav`); honey kg becomes
  saleable value at harvest (`tools/livestock/registry-apiary-harvest.ts:194–195,289`).
- **source-verified** `waterStressed` is published on every apiary view and the web desk.
- **source-verified** the haul charges real cash with an idempotent key and is repeatable under a
  new id/day, with per-phase chore accounting via `manageBees`/`withApiaryChoreCount`
  (`registry-livestock-bees.ts:358–370`).
- **source-verified** drought severity drives dearth classification; the enabling water action is
  dispatched and reachable through the public `manage_bees` tool.
- **not re-probed** no `--seed 1` dispatcher run or counterfactual comparison was executed; no
  tests were run. Findings rest on static file/symbol evidence.

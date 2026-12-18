# Stage 02 — Housing and siting (best and worst)

**Verdict: partially functional.** The species housing cap is enforced and reaches several live readouts, paddock rest is a real clocked mechanic, and shear relief is real state. But the agent gets no pre-purchase siting/heat disclosure, and the range-housing trade offered at purchase is not applied to sheep.

Context: seed `farmbench`, ruleset `realism_v1`, detail `individual`, opening `standard`, horizon 365 days. No runtime probe.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `HERD_HOUSING_CAPS.sheep = 80` and is the buy-side cap too | source-verified | `src/farmbench/engine/livestock-constants.ts:55-64`; `registry-livestock-sales.ts:1636-1645` |
| The cap has live callers: welfare space score, ammonia, lameness density, heat density | source-verified | `src/farmbench/engine/livestock-welfare.ts:98`; `livestock-husbandry.ts:1912, 2112`; `livestock-ration.ts` heat input via `livestock-husbandry.ts:217-226` |
| Overstocking is priced twice: welfare space score and overstocking condition/mortality | source-verified | `livestock-welfare.ts:102-107`; `src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty`, `#overstockingMortalityUplift` |
| Paddock rest is 21 days with an 8 cm residual; rotation refuses an unrested paddock | source-verified | `src/farmbench/engine/grazing.ts:68-70`, `#checkRotation` |
| Night rest clock regrows pasture and decays parasite load 0.95/day | source-verified | `src/farmbench/engine/grazing.ts#advancePaddocksNight`, `#PARASITE_DECAY_PER_REST_DAY` |
| Pasture growth uses rain, soil N, season stage and drought factor on the livestock night pass | source-verified | `src/farmbench/engine/livestock.ts:462-486`; `housing-grazing.ts#pastureGrowthKgHa` |
| `shearReliefActive` reads the persisted shear stamp and is sheep-gated | source-verified | `src/farmbench/engine/livestock-husbandry.ts:1800-1810` |
| Shorn sheep recover half the heat-intake loss | source-verified | `livestock-ration.ts:1046-1058`; `livestock-husbandry.ts:230-239` |
| Hot weather without relief raises flystrike and strike mortality (0.4 health/day, 0.001 mortality unshorn; 0.15/0 shorn) | source-verified | `livestock-husbandry.ts:735-759, 873-892` |
| Paddock tools are registered (`move_herd`, `rotate_pasture`, `graze_paddock`, `create_paddock`) | source-verified | `src/farmbench/tools/registry/housing.ts:1105, 1129, 1295` |
| Positive/negative sheep housing and shear cases | committed-artifact | `tests/unit/entity-readiness/animals-sheep.test.ts:318-375` |

## End-to-end trace

- **Exposed.** `buy_livestock` accepts `housing: confined|range` and `housingId`; housing tools (`move_herd`, `rotate_pasture`, `graze_paddock`) are registered in the housing domain.
- **Reachable.** The cap is checked at purchase before the structure branch, so a big barn cannot bypass the 80-head species cap.
- **Executed.** Housing cap → `herdWelfare` space component; `advancePaddocksNight` on the livestock system night pass; `grazing.checkRotation` for paddock moves; `shearReliefActive` inside `herdDiscipline`.
- **Effective.** Overstocking lowers welfare and raises mortality; stale/unrested paddocks refuse grazing and carry parasite load; shearing measurably reduces heat and fly penalties.
- **Observable and recoverable.** `get_herd_status`/observation publish welfare band, capacity and heat. Worst-case gaps: no pre-purchase disclosure (SHEEP-04).
- **Settled and durable.** Paddock rest days and shear stamps persist on state and survive the year boundary.
- **Repeatable and economical.** Rotation is reachable from a fresh opening (paddocks start rested 21 days).

## Findings

### SHEEP-04 (Medium) — no pre-purchase siting or heat disclosure

`get_livestock_guide` is the only pre-purchase guide, and it reads only the `dairy_cow` catalog row (`src/farmbench/tools/livestock/livestock.ts:29-84`). `buy_livestock` returns cost, starter feed/water, housing choice and age, but no heat exposure, paddock capacity, shade/shelter advice or worst-siting warning (`registry-livestock-sales.ts:2376-2400`). The prompt's note that SH-04 remains open is confirmed **source-verified**. Fix: extend `livestockGuide` to a species-parameterized read (sheep: pasture/paddock rest, 80-head cap, heat/flystrike window, shear relief) and include a forecast band in the buy result.
Positive scenario: on a 35 °C forecast day, the guide and buy result warn that an unshaded, unshorn flock will lose intake and face strike risk. Negative: a cool day shows no warning and does not fabricate one.

### SHEEP-12 (Low) — range housing promises fox exposure that sheep never get

`buy_livestock`'s description and comment say range is "healthier, exposed to fox raids" and the handler sets `housing: 'range'` for sheep (`registry-livestock-sales.ts:1854-1858`; `src/farmbench/tools/livestock/livestock.ts:110-111`). But `applyFoxRaid` takes head only for `layer`/`broiler` ranging flocks without predator proofing (`src/farmbench/engine/livestock-tick-helpers.ts:33-78`). For sheep, the range downside in this path does not exist; predation is a separate opt-in seam (`manage_predation`). Fix: either scope the description to poultry or route sheep range flocks through the predation seam's coyote/fox risk. Positive scenario: a ranging, un-proofed sheep flock loses head to a fox during a fox raid. Negative: a confined flock is unaffected.

### Verified good practice / bad practice

- **Best:** pasture with paddock rotation, shorn before heat, predator-proofed, within 80 head. All of these move persisted state (`welfare spaceScore`, heat factor, flystrike penalty, parasite decay).
- **Worst:** continuously grazed paddock (rotation refused, parasite load high), hot humid spell with full fleece (0.4 health/day strike penalty), overstocked pen (> 80 head → 0 space points and mortality uplift). These are real, not cosmetic.

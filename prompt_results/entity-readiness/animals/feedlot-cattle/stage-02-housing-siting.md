# Stage 2 - Housing and siting: best and worst

**Entity:** `feedlot`. **Scenario:** seed `farmer-seed-14`, `realism_v1`, 20 head, pen + confinement barn, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** The 60-head cap and facility design capacities are enforced at purchase and the pen-condition gain band is live, but the agent has no pre-purchase brief of facility capacity, THI or pen condition (FF-F06).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `buy_livestock facilityId`; `manage_livestock shelter/microclimate`; `remediate_pen`; `manage_predation`. |
| Reachable | PASS | Facility optional; if supplied must exist for the species. |
| Executed | PASS | `buyLivestock` binds `facilityId` and rejects over design capacity; `penConditionGainFactor` runs in the tick. |
| Effective | PASS | 600-head confinement barn as a CFO, 1,000-head open lot as non-CFO; over-capacity rejected; pen condition scales gain 0.75-1. |
| Observable | PARTIAL | Capacity appears in rejection data, and pen condition can be remediated; no pre-purchase guide row. |
| Settled / durable | PASS | `facilityId`, bedding condition persist. |
| Repeatable | PASS | Remediation once per phase; manure handling repeats. |

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Facility bind | `buy_livestock {facilityId}` | catalog facility for feedlot | `buyLivestock` | `herd.facilityId`; rejects `current + head > design_head_capacity` | n/a | `facilityId` | `HOUSING_CAP_EXCEEDED` data | none | `registry-livestock-sales.ts#buyLivestock` | source-verified |
| Facility capacity | engine | purchase | `design_head_capacity` 600 / 1,000 | capacity check | n/a | none | error data | none | `catalog/data/animals/animals.json`; `manure-management.ts` | source-verified |
| Pen condition | Night | every feedlot | `penConditionBand` / `penConditionGainFactor` | gain factor from bedding condition and tMinC (frozen < 0 C) | `advanceHerdForTick` | `predation.beddingConditionPct` | band (clean/wet/muddy/frozen) | realized loss | `livestock-husbandry.ts#penConditionGainFactor` | source-verified |
| Remediate | `manage_livestock action=remediate_pen` | once per phase | `remediatePenLivestock` | books one 3,500c pen round | n/a | pen history | result | cash | `registry-livestock.ts#remediatePenLivestock` | source-verified |
| Shelter | `manage_livestock action=shelter` | livestock owned | husbandry handler | `shelterKind` | thermal mitigation | herd field | notice | cost | `livestock-ration.ts#shelterThermalRelief` | source-verified |

## Findings in this stage

- **FF-F06 (Medium)** - `get_livestock_guide` publishes only dairy cycle/TMR and the layer starter, plus forecast tMax/tMin; it does not publish feedlot facility options/capacities, CFO class, THI or pen condition, so the agent cannot see the 600/1,000-head trade-off before committing cash. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#ff-f06).

## Positive evidence

- Facility capacity is enforced before cash or head moves; an unknown facility id returns `UNKNOWN_ID`.
- Pen condition is a live gain authority (clean 1, wet 0.95, muddy 0.85, frozen 0.75), not a notice, and a paid remediation exists. This resolves the prior report's "no mud/cold-pen penalty authority" claim: the authority is `penConditionGainFactor`.
- Overstocking is also charged through welfare density, so a pen over the cap is doubly visible.

## Negative evidence / gaps

- No pre-purchase brief (FF-F06).
- Facility design capacities (600/1,000) are far above the 60-head species cap, so the facility check can never bind for feedlot; facility choice is effectively a label/manure-handling choice, not a capacity constraint.

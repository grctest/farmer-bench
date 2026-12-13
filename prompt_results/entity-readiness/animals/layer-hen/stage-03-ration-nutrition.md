# Stage 3 - Ration and nutrition: good and bad

**Entity:** `layer`. **Scenario:** 60 hens, seed `farmer-seed-11`, `realism_v1`, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Fully functional.** `layer-ration` is the required ration, `cattle-grain` is a scored substitute, seasonal `layerFeedIndex` and heat intake are consumed on live paths, and the abrupt-switch penalty is real.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `manage_livestock action=feed` accepts `components`, `rationId`, `inventoryLotId`, `quantityKg`, `bunkCmPerHead`, `transitionDays`, `moldRisk`. |
| Reachable | PASS | Feed is a direct chore; inventory and cash are checked; starter reserve covers three days at purchase. |
| Executed | PASS | `feedLivestock` debits named lots, credits the herd reserve, stamps `feedLot.components` and `lastRationChange`. |
| Effective | PASS | `evaluateRation` completeness drives gain and yield; `rationSwitchPenalty` adds a health penalty; `layerFeedIndex` adjusts forage/ration need by season; `heatIntakeFactor` cuts intake at >=32 C. |
| Observable | PASS | Incomplete/substitute-only notices; `get_herd_status` publishes feed reserve and sufficiency. |
| Settled / durable | PASS | Reserve kg and value persist; consumed value posts once to `feed` / `inventory`. |
| Repeatable | PASS | Daily feeding is repeatable; no once-key prevents the next day. |

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Ration definition | read via feed validation | engine constant | `SPECIES_RATIONS.layer` = required `['layer-ration']`, substitutes `['cattle-grain']` | n/a | `herdDiscipline` | n/a | guide publishes ration | n/a | `livestock-ration.ts#SPECIES_RATIONS` | source-verified |
| Feed | `manage_livestock action=feed` | livestock owned | `feedLivestock` | lot debit, reserve credit, `feedLot` seam | n/a | `feedReserveKg`, `feedReserveValueCents`, `feedLot.components` | notices | feed/inventory entry | `registry-livestock.ts` feed handler | source-verified |
| Ration score | nightly | herd discipline | `evaluateRation` | `gainMultiplier *= outputMultiplier`; yield `*0.85` substitute-only or `*0.6` incomplete | `livestock-tick.ts#advanceHerdForTick` | herd health/condition | "incomplete ... ration" notice | none direct | `livestock-ration.ts#evaluateRation` | source-verified |
| Switch penalty | nightly | herd discipline | `rationSwitchPenalty` | health penalty per day until settled | same | `feedLot.lastRationChange*` | "abrupt ration switch still settling" notice | health only | `livestock-ration.ts#rationSwitchPenalty` | source-verified |
| Seasonal index | feed/forage need | `layerFeedIndex(cropDay)` | `grazing.ts` forage need, `registry-livestock.ts` readout | scales need 0.94-1.06 | n/a | none | `layerFeedIndex` in feed data | feed cost | `livestock-ration.ts#layerFeedIndex` | source-verified |
| Heat intake | nightly | layer without a care ledger gets the baseline factor; managed herds get it in `herdDiscipline` | `heatIntakeFactor` | effective yield multiplier | `advanceHerdForTick` | none | thermal bands | none | `livestock-ration.ts#heatIntakeFactor` | source-verified |

## Findings in this stage

None. (The species-blind band is L-F07 under Stage 4.)

## Positive evidence

- A correct `layer-ration` scores complete; `cattle-grain` is a substitute, so it eats at the substitute-only 0.85 yield multiplier rather than being treated as complete.
- Water need is 0.25 L/head/day from the catalog and is scaled by drought in `herdSufficiency`; the water reserve is settled separately (`manage_water`).
- The switch penalty reads persisted `lastRationChange` day/phase, not a caller `transitionDays` label.

## Negative evidence / gaps

- The `transitionDays` argument is accepted by the schema but the penalty authority uses the persisted last-change ordinal; a caller-supplied transition length does not shorten the acidosis window. This is a readout/argument drift rather than a state bug, and is reported here rather than as a separate finding.
- The catalog's `beef_cow_calf` feed list includes the poultry `layer-ration` SKU; for layers the catalog list is correct (`layer-ration`).

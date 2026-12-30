# Stage 2 — Mix design

**Verdict: Partially functional (source-verified; not runtime-probed).**

## Tool surface and trace

| Gate | Public tool / action | Schema & registration | Handler | Mutation | Observation | Evidence |
|---|---|---|---|---|---|---|
| Exposed | `order_input` (`M/A/E`) | `inputs.ts:157-172`, `inputActionSchema('order_input')` | same invoke → `placeInputOrder` (engine/inputs) | orders feed lots for next-morning delivery | `dueDay`, `etaTick` | source-verified |
| Exposed | `mix_tmr` (`M/A/E`) | `inputs.ts:596-652`; declared schema admits hay/silage/grain/protein/mineral lots, `padWaterFraction`, `padTemperatureC`, `trafficOverride`, `silageFrozen`, `haySoaked`; domain `inputs`; livestock-only gate via `LIVESTOCK_ONLY_TOOLS` (`registry.ts:1060-1069`) | `inputs.ts:653-1216` | requires a delivered, serviceable `tmr_mixer`; posts fuel+wear; debits the four component lots; creates `tmr-ration` lot with `components`, `grainSharePct`, `tmrMix`; stamps `fedTMRUntilDay` on one dairy herd | returns `lotId`, `valueCents`, `machineId`, `wearPoints`, `condition` | source-verified |
| Exposed | `manage_livestock action=feed` (`M/A/E`) | `livestock.ts:131-140`; generated schema admits `components`, `rationId`, `inventoryLotId`, `quantityKg`, `phase`, `transitionDays`, `bunkCmPerHead`, `moldRisk` (via `V3_HANDLER_ARG_KEYS`/`COMMON_TOOL_ARG_KEYS`) | `feedLivestock` `registry-livestock.ts:519-1161` | debits lot(s), credits `feedReserveKg`/`feedReserveValueCents`, persists `feedLot` (`components`, `phase`, `rationId`, `bunkCmPerHead`, switch date), `healthPct` hit, `fedTMRUntilDay` | returns `consumedComponents`, `rationCompleteness`, `missingComponents`, `outputMultiplier`, `feedHazardCode`, `bunkCode` | source-verified |
| Scored | `evaluateRation` | `livestock-ration.ts:195-273` | feed handler calls it at `:646`; Night `herdDiscipline` calls it at `livestock-husbandry.ts:283` | — | `RATION_INCOMPLETE` / `FORBIDDEN_COMPONENT` codes; multiplier 0.45/0.5/0.7/0.75/1 | source-verified |
| Effective | gain / yield | `herdDiscipline` folds `outputMultiplier` into `gainMultiplier`, dairy `yieldMultiplier` and `healthPenalty` (`livestock-husbandry.ts:276-320`) | `advanceHerdForTick` uses `effectiveDiscipline` in `finalizeHerdTick` (`livestock-tick.ts:556-568, 933-955`) | persisted `avgWeightKg`, `productUnits`, `healthPct` | `gainPerKgFeed`, cover days | source-verified |

## Checks

- **Ration completeness reaches gain, not just the response**: `herdDiscipline` multiplies `gainMultiplier` by `completeness.outputMultiplier` (and `1 - rationOutputDebitPct`) and applies a dairy yield multiplier and health penalty; `finalizeHerdTick` uses that discipline for `gainKg` and `unitsPerHead`. Source-verified.
- **No standalone scoring tool**: confirmed — `evaluateRation` is not exposed; the only way to score a mix is to feed it (or read `herdDecisionProjection`).
- **Wagon-mixed lot is authoritative**: `feedLivestock` uses `lot.components` when the lot is `tmr-ration` and ignores caller `components` (`registry-livestock.ts:603-614`), avoiding double-debit.
- **Opt-in recovery is unreachable**: `allowIncompleteRation`, `allowHazard`, `rationPolicy` are read by the handler and `optInArg: 'allowIncompleteRation'` is published on refusal, but none are in `fallbackArgKeysFor('manage_livestock')` / `VALIDATION_ARG_KEYS`, and the generated schema is closed (`additionalProperties: false`). The recovery path cannot be called through the public dispatcher. **RF-02 (High).**
- **`mix_tmr` requires four categories**: handler requires hay + silage + grain (or protein alias) + mineral and a 40–85 % grain share (`inputs.ts:660-701`). The brief's "at least two feed lots" is not the implemented rule. **RF-06 (Low).**
- **Schema vs handler**: `quantityKg` generated as `number`; handler requires `Number.isSafeInteger` → float passes schema then fails handler. **RF-09 (Low).**

## Stage verdict

The mix-design loop is fully wired from purchase through mixing, feed and Night settlement; the advertised incomplete-ration opt-in is not expressible on the public schema (High), and some doc/schema drift remains.

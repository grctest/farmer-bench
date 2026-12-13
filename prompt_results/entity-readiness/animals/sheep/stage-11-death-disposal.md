# Stage 11 - Death, disposal and disease failure

**Status: Partially functional (source-verified).** Head loss settles through one value write-down, dead animals are refused at sale, and disposal is priced. The 2,190-day lifespan is advisory only, and the copper mortality path can fire more than once per event (SHP-01).

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Death removes head and value once | tick/actions | `livestock-tick-helpers.ts#settleMortality`; `livestock-value.ts#removeHeadAndValue` (proportional, re-apportions cohorts, asserts conservation) | `herd.head`, `valueCents`, cohorts | `get_herd_status` | mortality write-off entries | source-verified |
| Dead animals are not saleable | sale outlets | `livestock-sale-gate.ts#livestockSaleGate` `DEADSTOCK_NOT_SALEABLE`; `saleGateForHerd` checks individual dead/status; `registry-livestock.ts#DEADSTOCK_REJECTION_CODE` | individuals | `blockedIds` | none | source-verified |
| Disposal clears the gate | `manage_livestock`/care dispose | `livestock-husbandry.ts#disposalCompoundCharge` (cap), paid dispose retires dead rows | deadstock state | `DISPOSAL_COMPOUND_CAP_CENTS` | disposal cost | source-verified |
| Copper toxicity applies mortality/vet/withdrawal | `feed`, `minerals` | `livestock-nutrition.ts#applyCopperPoisoning` (`COPPER_POISONING_MORTALITY_SHARE=0.2`), vet 5,000 + 750/head | individuals/treatments | outcome tag | ledger + head | source-verified |
| Exactly once per copper event | Night | `applyNightlyCopperDose` dedupes on `(lot, year, day)` only; no reserve consumption | dose stamps | none | n/a | source-verified |
| 2,190-day lifespan ends a productive life | cull advice | `cullClassForHerd` ages at 2190; no age-based death system | n/a | cull advice only | n/a | source-verified |
| Invariant hub runs at Night close | `end_phase` | `tick.ts#runTick` -> `state/invariants.ts#assertStateInvariants` -> `invariants-livestock.ts#assertLivestock` | validates state shape | failure throws | n/a | source-verified |

## Trace

Deaths enter through the tick's mortality settlement (daily loss, thermal,
disease, overstocking, predation) or through an action (copper, depopulate,
euthanasia). `settleMortality` reduces head and value together; the per-head table
marks victims, and the deadstock gate refuses any sale until disposal retires the
rows. The invariant hub validates bounds and ledger consistency at Night close.

## Findings

- **SHP-22 (Low):** the 2,190-day sheep lifespan never ends an animal; it only feeds the cull recommendation. There is no age-based mortality or forced cull, so a flock can outlive the published lifespan indefinitely. Fix (if intended): add a seeded senescence mortality after `lifespanDays` in the herd tick, or make `cull_advice` an actionable alert. Positive: an aged flock is flagged and eventually dies/culls. Negative: a young flock is unchanged.
- **SHP-01 (High):** repeated Night copper mortality and withdrawal extension without a vet posting - see stage 3.
- **SHP-06 (Low):** the vet visit does not clear per-head copper stamps - see stage 5.

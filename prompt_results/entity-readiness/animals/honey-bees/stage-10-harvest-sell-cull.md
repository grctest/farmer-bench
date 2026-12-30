# Stage 10 — When to harvest, sell and cull, and price by grade

**Verdict: Fully functional (source-verified).**

Evidence class: `source-verified` only.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Exposed | `manage_bees action=harvest`, `manage_bees action=dispose_colony`/`sell_hive`, `sell_product product=honey_extracted`; `get_apiary_quality` grade/standing | `registry-apiary-harvest.ts`, `registry-livestock-bees-actions.ts`, `registry-livestock-sales.ts` | source-verified |
| Reachable | Harvest phase-gated to evening and once per day; sale requires no withdrawal/residue hold (`honeyTradeBlocked`); sell_hive refuses reserved, dead, withdrawal, or distressed colonies; dispose_colony refuses reserved colonies | handlers | source-verified |
| Executed | Harvest grades from persisted hive state, creates a `honey_extracted` lot with the worst grade, applies storage quality, and charges extraction labour from state wages | `harvestApiaryHoney` | source-verified |
| Executed | Sale re-derives `honeyStateGrade(state)` and takes the worst of it and the lot grade; a caller price argument is rejected (`INVALID_SALE`, `PRODUCT_PRICE_ARGS`); lot price uses catalog base and grade multiplier | `sellLivestockProduct`, `honeyStateGrade` | source-verified |
| Executed | Withdrawal/residue gates call `apiarySaleBlocked` from the sale outlet and the apiary wrappers; residue is cleared only by disposal or a persisted passing re-sample | `food-safety.ts#apiarySaleBlocked`, `clearApiaryResidueViolation` | source-verified |
| Effective | Pollination contract settlement obeys the same fee factor and once-keys (stage 9); a queenless/mite-ridden/starved colony drops out of `effectiveHives` (population ≤ 0 excluded; low health scales the share) | `engine/bees.ts#effectiveHives` | source-verified |
| Effective | `buy_livestock`/`manage_bees establish` carries the 25000 hive value to NAV via `valueCents`; `sellHiveColony` removes the colony and posts cash once (no repeated sale of a sold hive) | `sellHiveColony`, `scoring.ts` | source-verified |
| Settled | Sale posts cash/inventory with grade multiplier; harvest posts inventory/livestock_sales + labour/cash; dispose posts losses/apiary write-off | handlers | source-verified |
| Observable | `get_apiary_quality` publishes `honeyGrade`, `storedGrade`, `storageLossPct`, `buyerStanding`; `apiaryAlerts` publishes smoke/withdrawal/queen alerts | `foundation.ts#apiaryQuality` | source-verified |
| Caller override | Grade/moisture/purity/health/price attestations are ignored (echoed in `ignoredArgs`) or rejected; honeyStateGrade only allows a lower declared grade | `tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`, `honeyStateGrade` | source-verified |

## Findings

- No defect in grade/multiplier settlement or fee gate for this stage.
- Note: `sellHiveColony` does not itself raise `apiaryColonyHighWater`, but the high-water is monotonic from establish/split, so ids are still never reused (verified by `assertStateInvariants`).

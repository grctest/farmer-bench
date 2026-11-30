# Findings and fixes — pumpkin

Severity follows the shared consequence contract: Critical (state corruption/money mint/core-loop), High (major missing consequence or exploitable bypass), Medium (partial mechanic/hidden state), Low (document drift).

## F-PK-01 — High — Bruise/rough-handling has no dedicated loss symbol or clock

**Finding.** No stand or lot field accumulates bruise from handling, and no Night caller progresses it. Bruise reaches outlets only indirectly: recorded holding conditions through `engine/crop-quality.ts#produceHoldingLoss` (rot/chill terms) and the generic `storageLossPct` steps in `engine/postharvest.ts#postharvestProduceGrade` (B at 0.10, C at 0.25). A bruised-but-cool lot held inside 10–13 C shows no worsening curve and no grade consequence for the bruise itself.

**Fix.** Add a bounded `bruisePct` to the produce lot written at harvest/handling, progressed by the Night holding pass, folded into `postharvestProduceGrade` as a grade-ceiling factor, and surfaced in a handling-risk alert with the sort/diversion order as `enablingTool`.

**Positive regression.** Rough-handled vs careful lots under identical holding show a persisted quantity/grade gap for the bruised lot at real sort cost.

**Negative regression.** A careful lot shows `bruisePct = 0` and no alert; a caller-supplied "premium" label without handling truth cannot clear the persisted share.

## F-PK-02 — Medium — No pumpkin-named frost fruit-injury grade; no handling/spray early warning

**Finding.** Frost before harvest reaches the pumpkin lot only through generic stand-level factors (`engine/timing-curves.ts#frostKillFactor`, the seeded `plantingFrostStandFails` path, and the harvest overlay's generic damage shares). No pumpkin-specific frost fruit-injury grade symbol was found, so frosted mature fruit is priced through the generic channel rather than a named injury grade. Likewise, rough-handling risk and bloom-time spray drift onto hives have no pre-loss pumpkin-facing alert: the spray seam is advisory-only (`engine/bees.ts#bloomSprayHiveRisk`) with no threshold, deadline or enabling tool surfaced before fruit set is lost.

**Fix.** Add a bounded frost-injury share to the pumpkin harvest overlay with a named grade ceiling, and publish handling-risk and bloom-drift alerts in `engine/observe-alerts.ts` keyed to frost forecast, handling events and hive foraging state, each with a resolving `enablingTool`.

**Positive regression.** A frosted stand shows the named injury share and grade ceiling in the harvest report and every outlet price.

**Negative regression.** An unfrosted, unsprayed stand shows zero injury and raises no alert; a caller claim of "no frost" cannot clear a forecasted injury.

## F-PK-03 — Low — Grade-discount anchor is in the wrong module per prompt text

**Finding.** The prompt anchors `GRADE_DISCOUNTS` under `engine/market-sale-paths.ts`, but the table is defined in `engine/grade-discounts.ts#GRADE_DISCOUNTS` (with `CANONICAL_GRADE_DISCOUNTS` as the same object) and consumed via `qualityAdjustedPriceCents`/`gradeMultiplier` in the sale path. This is link drift, not a behavior defect: every outlet still consumes the same discount truth.

**Fix.** Update the audit reference to `engine/grade-discounts.ts#GRADE_DISCOUNTS` and keep the canonical alias documented.

**Positive regression.** A `chilled`/`rotted` pumpkin lot takes the identical discount at `processor`, `food_hub`, `direct_csa` and fallback.

**Negative regression.** A caller-supplied grade string with no persisted lot truth changes no outlet price.

## Verified as current (not findings)

- Produce cool chain is live: 168–336 h holding with 10–13 C / 70–75% RH safe window (`grain-handling.json` pumpkin profile), `produceHoldingLoss` with `chilled`/`rotted` grades and 0.85 clamp (`engine/crop-quality.ts#produceHoldingLoss`), and the `hold_produce` conditions tool (`tools/registry/storage.ts:2243`).
- `postharvestProduceGrade` steps A→B at 0.10 and B→C at 0.25 persisted loss (`engine/postharvest.ts#postharvestProduceGrade`); graded-lot shelf-life stamps persist (`GradedLotState`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` = 7).
- Strong pollination is live: pumpkin `[1 hives/acre, sensitivity 1]` (`engine/bees.ts#CROP_POLLINATION`), consumed by `pollinationFactor` and the bloom-spray hazard rule.
- Unsigned pumpkin is sale-strict: `contractSaleMode` returns `no_contract` (`engine/timing-curves.ts#CONTRACT_SALE_STRICT_CROPS`), refused with lot id (`engine/market-sale-paths.ts#contractSaleRefusal`) and zero-priced in `settledLotPriceCents`; the harvest report separately records the priced 0.8x `spot_fallback` (`#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR`).
- The `fresh_pumpkin` programme gates its 1¢/lb premium on `cool_holding_log`, `hand_harvest_labour_record` and `grade_certificate` (`engine/specialty-contracts.ts:851`); forged caller labels cannot substitute for persisted evidence.
- Pound accounting holds: 25,000 lb/ac at 4¢/lb (`pumpkin.json`), fruit-water moisture with null grain-drying gates, and traceable lot identity (`food-safety.ts#traceabilityComplete`).
- Replant economics, settlement tickets, replay dedup and `assertStateInvariants` all have current source callers.

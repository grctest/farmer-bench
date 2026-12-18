# Gate 10 — Repeatable and economical (pumpkin)

Verdict: **Partially functional** (committed-artifact arithmetic; not re-probed).

A second pumpkin season is structurally reachable and a contracted crop is profitable on a bounded budget, but the pollination ceiling (30 colonies on 40 acres) caps the strong-pollination bonus, the hand-harvest cost can be avoided, and an uncontracted crop has no sale outlet. Guard paths fail as named refusals, not throws.

## Trace tuple

| Element | Record |
|---|---|
| Public tool/action and schema | Second-season `plant_field`, `harvest_field`, `hold_produce`, `sign_marketing_contract`, `sign_specialty_contract`, `settle_specialty_contract`, `manage_harvest`, `manage_bees`. |
| Registration/availability predicate | `registry.ts#availableToolsForState`; phase-only. |
| Handler | Planting/harvest/storage/specialty handlers from gates 1–9. |
| Engine mutation | Harvest clears the annual stand (`crop-completion-harvest.ts#applyHarvestFieldChanges`), `fieldHistory` is bounded to 4 seasons, `signedSpecialtyContracts` keeps a settled-lot list, `apiary` caps colonies at 30 (`apiary.json colony.max_colonies`). |
| Scheduler/Night caller | Scheduler completion; Night agronomy, apiary and finance passes. |
| Persisted state | Same as gate 5, plus `apiaryContracts`, `apiarySeams`, `directSales`, `harvestSummaries`. |
| Observation/alert | Field status, storage slice, contract deadlines, apiary alerts. |
| Recovery action | Replant, re-sign, re-hold, budget actions. |
| Buyer/disposal gate | Same as gate 8. |
| Ledger/NAV settlement | Same as gate 9. |
| Exact source symbols | `catalog/data/crops/pumpkin.json`; `catalog/data/grain-handling.json` (pumpkin produce row 248-268); `catalog/data/markets/markets.json` (pumpkin channels); `catalog/data/apiary/apiary.json` (`max_colonies: 30`, `pollination_fee_cents_per_colony: 5000`, `hive_value_cents: 25000`); `catalog/data/products/seed.json` (`seed-pumpkin` 4,200 ¢/lb); `engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR.pumpkin`; `engine/bees.ts#requiredHivesPerAcre`. |
| Evidence class | committed-artifact (arithmetic over catalog constants) |

## Repeatability

- A harvested annual stand is removed in the same completion that writes the history yield, so the field is free for a second pumpkin season once the harvest route exists. **In the default zoned run the harvest route is blocked (F-00), so the second season is structural, not currently reachable end-to-end.**
- `ROTATION_INTERVAL_YEARS.pumpkin = 2`: a second consecutive pumpkin is allowed (free will) but carries a rotation warning and inoculum pressure through `refinedRotationQualityFactor` (management quality) rather than a hard refusal.
- A signed `fresh_pumpkin` contract returns `alreadySigned` on re-sign; a new lot in year 2 can settle under it because `settledLotIds` is per lot. The delivery scheduled row rolls to `yearIndex + 1` when its day has passed.
- Guards observed to fail as named refusals: `COLD_SEEDBED_ZERO_YIELD`, `CROP_FAILED`, `CROP_NOT_MATURE`, `FIELD_CROP_WORK_PENDING`, `NO_CONTRACT`, `MISSING_DOCUMENT`, `IDENTITY_GATES_FAILED`, `ALREADY_SETTLED`, `UNSOUND_LOT`, `CAPACITY_EXCEEDED`, `INSUFFICIENT_FUNDS`. No `HARNESS_ERROR` path was found in the pumpkin handlers.
- No second season was executed, so "no harness fault" is a source claim, not a runtime result.

## Support cost versus viability

Support cost is separate from viability: seed, hand crew, hive capital/fees, holding and freight are cash or capital costs; the yield and the programme premium are the revenue side. The hand-pick crew is the largest avoidable support cost (max(45,000 ¢/day, 12,000 ¢/ac)).

## Bounded enterprise budget (arithmetic over catalog constants)

Assumptions, all explicit: 40 acres on soil class B (`0.85` multiplier), full seed rate and population (potential 25,000 × 0.85 = 21,250 lb/ac before daily-quality), cumulative season quality `q` central 0.7 (range 0.5–0.85), price 4 ¢/lb, `fresh_pumpkin` premium 1 ¢/lb only when a programme settles, and no machinery/fuel depreciation.

| Line | Low (q 0.5) | Central (q 0.7) | High (q 0.85) |
|---|---|---|---|
| Biological yield (lb/ac) | 10,625 | 14,875 | 18,063 |
| Commodity revenue at 4 ¢ ($/ac) | 425.00 | 595.00 | 722.50 |
| Programme premium at 1 ¢ ($/ac) | 106.25 | 148.75 | 180.63 |
| Seed (1.5 lb × $42) | −63.00 | −63.00 | −63.00 |
| Hand crew (12,000 ¢/ac) | −120.00 | −120.00 | −120.00 |
| Lease (22,500 × 0.12 ¢/ac) | −27.00 | −27.00 | −27.00 |
| Margin before machinery/hives ($/ac) | 321.25 | 533.75 | 693.13 |
| Margin without the programme ($/ac) | 215.00 | 385.00 | 512.50 |

Pollination ceiling: pumpkin requires 1 hive/ac, so 40 acres needs 40 hives. The apiary cap is 30 colonies, and `pollinationFactor` coverage is `min(1, hives/(acres × 1))`, so coverage never exceeds 0.75 and the strong-pollination factor can reach at most `1 + 0.15 × (2 × 0.75 × forage − 1)` ≈ 1.075 (not 1.15). Hive capital is 25,000 ¢ each (750,000 ¢ for 30) plus a per-colony pollination fee (catalog 5,000 ¢, deposit share 0.25). The exact fee direction was not used in the budget because the acceptance posting reads as a cash debit to cash (asset increase) while the handler guards it like a payment; see `verification.md`.

Without any contract the crop has no sale outlet (pumpkin is a strict contract crop), so the economic result collapses to donation or a stranded, decaying lot. With a contract the budget above is positive at every quality assumption.

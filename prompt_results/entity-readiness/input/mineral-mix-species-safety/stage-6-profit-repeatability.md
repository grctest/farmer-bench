# Stage 6 — Repeatable and economical

## Scope

The beyond-stage-5 gate: a second dose is not double-charged, the species switch has a real economic recovery path, and the entity's dose, health and withdrawal reconcile with NAV.

## Verdict

Source-verified with one open High caveat (MIN-01). Runtime not re-probed.

## Evidence matrix

| # | Claim | Source | Evidence class | Result |
|---|---|---|---|---|
| 6.1 | Night copper is at-most-once per lot/year/day | `applyNightlyCopperDose` (`livestock-nutrition.ts:926`), stamp check 952, stamp write 972-975 | source-verified | present |
| 6.2 | `feed` action copper is at-most-once per lot/year/day | `registry-livestock.ts:761-778` checks `copperDoseStamps`; writes stamp at 951-956 | source-verified | present |
| 6.3 | `minerals` action is **not** deduped or stamped | `mineralsFollowup` (692) has no `copperDoseStamps` reference; every call calls `applyCopperPoisoning` (775-782) | source-verified | caveat MIN-01 |
| 6.4 | Stamp list is bounded and valid | `MAX_COPPER_DOSE_STAMPS` 16 (`livestock-nutrition.ts:107`); invariant `invariants-livestock.ts:167-178` | source-verified | present |
| 6.5 | Recovery Sku is distinct and priced | `feed.json:85` (`sheep-mineral` 240 c/kg) vs `feed.json:69` (`mineral-mix` 200 c/kg) | source-verified | present |
| 6.6 | Poisoning is priced | vet 5,000 + 750/head (97-99), deaths 20% at severity 1 (91), herd value drop in `applyCopperPoisoning` (801-809) | source-verified | present |
| 6.7 | NAV reconciles the herd value | `computeNav` (scoring.ts:1141) sums `herd.valueCents` (892-895) and adds the opening-vs-live condition delta (699-708) | source-verified | present |
| 6.8 | Copper deaths do not post a livestock write-off | no `livestockWriteOffEntries` call in the copper path; helper exists at `livestock-value.ts:448` | source-verified | caveat MIN-02 |
| 6.9 | Fixed-seed probe | not executed (no operator authorization) | runtime-probed: none | not re-probed |

## Complete trace

| Leg | Value |
|---|---|
| Public tool | `manage_livestock action=minerals`; `assess_copper_risk`; `order_input` |
| Handler | `mineralsFollowup` (692), `copperRiskFollowup` (1291), `order_input` (inputs.ts:158) |
| Mutation | lot inventory reduction (no feed expense — MIN-04); poison mutation (MIN-01 on repeat); vet bill ledger |
| Night caller | `advanceHerdForTick` → `applyNightlyCopperDose` (1968) dedupes via stamps |
| Observation | `herd.mineral.copper.doseStamps` count and `doseStampCap` (observe-alerts.ts:5348-5351) |
| Ledger effect | vet bill on poison; Nav reads `valueCents`; no write-off entry (MIN-02); no feed expense (MIN-04) |
| Exact symbols | `livestock-nutrition.ts#applyNightlyCopperDose` (926), `#copperDoseStampKey` (911), `scoring.ts#computeNav` (1141), `livestock-value.ts#livestockWriteOffEntries` (448) |
| Evidence class | source-verified; committed-artifact; runtime not re-probed |

## Economics (source-derived, not measured)

- **Misuse cost (10 sheep, 4 kg cattle bag):** 12,500 c vet + 2 dead head + 28 health points + 28-day sale block. Against a 10,000 c purchase price (a 50 kg bag at the 10% tier is 9,000 c), the misuse exceeds the mineral cost by orders of magnitude.
- **Correct switch:** 240 c/kg vs 200 c/kg (+20% per kg). On the same 10-head flock, a 4 kg corrective bag is 960 c. No second veterinary charge.
- **Repeatability:** the Night and `feed` paths are stamped and bounded; the `minerals` handler is the only repeat-charge hole (MIN-01). So a repeated same-day `minerals` call is not repeatable-economical: it double-bills and double-kills.

## Notes

- Stage-6 gate status: **partially met** by source trace; **not verifiable** at runtime. The concrete gap is MIN-01.

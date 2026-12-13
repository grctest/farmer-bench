# Findings and fixes - colostrum and neonatal farmer

Ranked, source-verified against current `src/farmbench`. No runtime probe.

Counts: **Critical 0, High 0, Medium 1, Low 1**.

Prior-review note: CN-A (two-day window and yearly reset), CN-B (state-derived mineral status published), CN-C (copper risk assessment and 28-day withdrawal live), CN-E (dam-side dystocia risk published) and CN-F (weaned-head accounting) were re-checked in current source and are not re-reported. CN-D is re-confirmed.

---

## Medium

### CN-D - Colostrum feeding mutates reserve and fed counts but posts no ledger entry and consumes no replacer lot

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/livestock-nutrition.ts#giveColostrum` (`livestock-nutrition.ts:434-510`); handler `src/farmbench/tools/livestock/registry-livestock-followups.ts#colostrumFollowup` (`registry-livestock-followups.ts:910-964`); reserve minted at birth in `registry-livestock-husbandry.ts:1530-1540` and `src/farmbench/engine/livestock-tick.ts:1832-1840`.
- Why: the survival intervention has no economic trace. The reserve is created from litter size x 2 L at calving (not bought), and feeding only decrements it; there is no ledger posting, no colostrum-replacer inventory lot and no way to buy more. An agent that misses the reserve cannot recover by purchasing replacer, and the profit comparison cannot attribute a cash cost to the intervention. It also means the intervention is strictly free, so the only cost of neglect is mortality.
- Exact fix: model colostrum as an inventory product (or charge a per-litre replacer price) - consume a `colostrum-replacer` lot on feeding (write down value, post `veterinary`/`feed` expense), let `order_input` supply it, and publish the lot/price in the status. If free dam colostrum is intended, keep it but price purchased replacer separately and expose both.
- Positive regression: feeding 4 L to 2 calves consumes 4 L of replacer, posts one expense, and the herd's reserve and mortality inputs match the fed count.
- Negative regression: dam-provided colostrum stays free, and a herd with no reserve cannot feed calves without buying replacer.

---

## Low

### L-67-1 - Newborn count is derived from colostrum litres, not actual births

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/livestock-nutrition.ts#recordHerdBirth` (`livestock-nutrition.ts:410-433`).
- Why: `newborns` increments by `round(litres / COLOSTRUM_LITRES_PER_CALF)`; callers pass `litter * 2 L`, so twins are inferred, not counted. A caller passing a different reserve (or zero, as the `calfLost` branch does) changes the tracked newborn count independently of real head born, which feeds `newbornShare` and neonatal mortality.
- Exact fix: pass the actual newborn head into `recordHerdBirth` and store it directly; use the reserve only for litres.
- Positive regression: a twin birth records `newborns: 2` regardless of the reserve passed.
- Negative regression: a lost calf records zero newborns and a death movement, as today.

# Stage 6 — Sale and profit (v4)

## Intended behavior

`lat.md/enterprise-economics.md#Apiary quality` and `prompts/06-honey-farmer.md` §3.6 require honey lots to settle into cash through buyer channels, with `resolveHoneyOversupply`, `HONEY_OVERSUPPLY_DISCOUNT_SHARE`, carryover cost and `buyerChannelGate`, and a profitable 365-day apiary year.

## Current state

**Works.** `sell_product` with `channel` is in the exported schema and spot/auction branches are reachable (HF-12 fixed). `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` settles the honey lot with grade and standing multipliers; grade reaches cash (HF-9 fixed half). Buyer standing derived from settled contracts supplies the premium/cap.

**Broken/missing.** HF-17 (still-open) over-discounts processing honey at sale (stage 5). HF-9 residual: oversupply discount is advisory. HF-15 is PARTIAL at benchmark level — `docs/reference/scripted-year-baseline.json` seeds 1/2/3 report −478,835 / +945,707 / +1,469,650 cents (2/3 profitable, seed 1 unprofitable); `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 only defines the published-flag threshold and `:40-55` fails closed when a published flag disagrees with recomputed profit in either direction; `lat.md/validity-evidence.md` and `README.md:3` record seed 1 unprofitable and seeds 2–3 profitable. No new apiary-pure season was probed, so the v3 apiary-only NAV figure is not asserted as current.

## Fix

Resolve grade double-application and oversupply posting; if an apiary-pure profit claim is required, publish a dedicated apiary driver band through the sanctioned reference scripts.

## Verdict

Honey reaches cash and benchmark profitability is honestly published (2/3 profitable, seed 1 unprofitable); pricing fidelity and apiary-pure payback remain open.

# Stage 7 - Profit

Re-audit, static only: no runtime probe and no 365-day run.

## Assessment

- **Drought is economically real for the apiary** (source-verified stages 2-3,
  5-6): nectar flow and honey gain fall with the desiccation factor, a long
  dearth drains colony health, winter rations must be bought, harvest quantity
  shrinks and pollination settlement is scaled (with a 0.4 floor).
- **Heat at bloom is only half-priced.** The crop side loses yield through
  `FLOWERING_HEAT_RULES`/`evaluateCropKillGates` (stage 4), and a killed stand
  can cancel contract delivery. The apiary side - pollination service, honey
  gain, colony health, water demand - reads no heat term, and the heat dome's
  uplift never reaches apiary weather. An agent cannot price a hot bloom on the
  bee side, so it cannot decide to feed, shade, water or move hives for heat
  with any feedback.
- The hedging edge the persona needs (feed before dearth, move to remaining
  bloom, do not rely on a heat-blasted pollination window) is therefore only
  half implementable: the drought half works, the heat half is invisible.
- **The registered counterfactual lens for this persona is not an apiary lens**
  (new, N6): `src/farmbench/runner/lifecycle-drivers-environmental.ts`, lines
  1125-1128, registers `drought-heat-at-bloom-farmer` as
  `cropLens(..., 'growing crops yield', 160, 45, ['irrigated', 'bloom-drought'])`,
  and `cropLens` (lines 529-543) only transforms crop yields. The honey
  enterprise is not in the lens evidence at all, so the persona's stated
  goal - running the apiary profitably - has no counterfactual proof either
  way.
- The committed reference year is unprofitable for a scripted driver:
  `docs/reference/scripted-year-baseline.json` records seeds 1/2/3 at
  -23,045,970 / -27,508,202 / -16,597,981 cents profit with zero harvested
  crop lots (**committed-artifact**). It says nothing about a honey-led
  strategy and is not evidence for or against the apiary edge.
- Static honey arithmetic is thin: the catalog prices extracted honey at
  500 c/lb (`src/farmbench/catalog/data/products/livestock.json`, lines
  20-33), a colony flows at 0.08 kg/day at full forage over a 181-day nectar
  season (`src/farmbench/catalog/data/apiary/apiary.json`, lines 14-16), and a
  hive costs 25,000 c (`hive_value_cents`). At full flow that is roughly
  14 kg - about 32 lb - per colony-season, i.e. about 16,000 c of honey per
  hive before labour and discounts, against a 25,000 c hive plus a 5,000 c
  pollination fee. The drought and dearth paths only reduce the honey side.

## Verdict

**The drought half of the reward signal is live; the heat half is cosmetic
for the apiary.** No fixed-seed 365-day run was executed in this audit, so no
profit claim is made - and the persona's own lens measures crop yield, not
honey.

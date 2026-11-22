# Stage 3 — Intake and ration response

The headline intake mechanic is real: `heatIntakeFactor` is applied through `herdDiscipline` to both weight gain and product (milk/egg) yield, on top of ration completeness, bunk space and shear relief. This is not a no-op — the factors multiply the gain and product terms that settle into herd state each tick. The weakness is perceptual and advisory: the cut is applied every phase but the warning is pushed only at Night, truncated to three notices, and never becomes an observation alert with an enabling tool.

## What works

- `herdDiscipline` (`src/farmbench/engine/livestock-husbandry.ts`, heat block `:326-350`) multiplies `gainMultiplier` and `yieldMultiplier` by `heatIntakeFactor(tMaxC)` whenever `weather.tMaxC >= 32`; a shorn sheep recovers half the loss via `SHEAR_HEAT_RECOVERY_SHARE = 0.5` (`:1160`). It gates on `herdUnderManagement` (`:37-59`), so a herd with a feed lot, care ledger, water quality, etc. — i.e. the persona's herd — takes the cut. [[lat.md/livestock-systems#Welfare and husbandry]] [[lat.md/livestock-systems#Nutrition and growth]]
- The multipliers are consumed by the live tick: `gainKg = feedConversionGainKg(...) * discipline.gainMultiplier` (`src/farmbench/engine/livestock-tick.ts:885-895`) writes `avgWeightKg` (`:896-899`); dairy/layer `productUnitsPerHead` multiplies `discipline.yieldMultiplier` (`:857,862,871`).
- Ration completeness is a live output multiplier too: `evaluateRation` (`livestock-ration.ts:175-227`) feeds `gainMultiplier` and (for incomplete TMR) `yieldMultiplier` in `herdDiscipline` (`livestock-husbandry.ts:144-158`). [[lat.md/livestock-systems#Nutrition and growth]]
- Milk quantity is genuinely settled: `dailyMilkKg` × `milkFeedFactor` × `discipline.yieldMultiplier` × mastitis/TMR/tank factors (`livestock-tick.ts:744-751,834-859`), then `updateLivestock` mints `productUnits` (`src/farmbench/engine/livestock.ts:262-264`); [[lat.md/livestock#Dairy and processing]].

## What is broken or missing for an AI agent

- **The warning is notice-only and Night-only.** `herdDiscipline` pushes a free-text notice (`livestock-husbandry.ts:344-350`) but caps its notice list to three (`:355`, `notices.slice(0,3)`), and the tick only copies those notices into farm state when `night` (`livestock-tick.ts:369-380`, code `HUSBANDRY_DISCIPLINE`). A heat cut applied in morning/afternoon phases is silent, and ration/bunk/parasite notices can crowd the heat notice out.
- **No enabling tool or structured data.** The notice is a string, not an alert with `requires: 'manage_livestock'` / `action: 'shelter'`; `buildObservation` has no heat or intake field (stage 1, F-02), so the agent cannot see the 0.95→0.7 multiplier or decide whether cooling pays.
- **Feed need is not itself heat-adjusted.** The tick's `feedNeedPerHead` (`livestock-tick.ts:598-651`) uses the catalog baseline plus a cold uplift / winter ration but no heat term; the heat effect is a *productivity* haircut, not a feed-requirement change. That is a defensible model choice, but the docs' phrasing that `heatIntakeFactor` "adjusts intake" via `evaluateRation` is misleading — `evaluateRation` takes no weather and the intake cut never reduces kilograms consumed.
- **No counterfactual calibration.** There is no test or driver asserting that a hot day with a barn produces more gain/milk than the same seed on open ground; the multipliers are published helpers whose season-level effect is unmeasured (F-07).

## How to fix

- Emit a structured heat alert from `buildObservation` (`observe.ts:2028-2052`) carrying `tMaxC`, `heatIntakeFactor`, the applied `gainMultiplier`/`yieldMultiplier` and `enablingTool`, and stop gating the notice copy on `night` (`livestock-tick.ts:369`); raise the `notices.slice(0,3)` cap or give heat its own notice code so it cannot be crowded out.
- Add a seeded property test comparing `avgWeightKg` and dairy `productUnits` for `shelterKind: 'open'` vs `'barn'` across a hot week, so the intake/gain/yield path is proven consequential rather than just present.
- Clarify the lat doc wording: `heatIntakeFactor` is applied in `herdDiscipline`, not inside `evaluateRation`, and it discounts output rather than the kilograms in the bunk ([[lat.md/livestock-systems#Nutrition and growth]]).

## Evidence

Source-verified: `livestock-ration.ts:175-227,723-727`; `livestock-husbandry.ts:37-59,144-158,326-355,1160`; `livestock-tick.ts:369-380,598-651,744-751,834-859,885-899`; `src/farmbench/engine/livestock.ts:262-264`. A one-year seeded driver probe was blocked by injected EIO; effects verified by tracing multipliers to persisted state. See folder README.

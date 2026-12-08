# Findings and fixes - honey bees

No runtime probe was run.

| ID | Severity | One line |
|---|---|---|
| HB-F01 | Low | Apiary chore cap (8/phase) is far below the 30-colony cap and the scaling rule is undocumented |
| HB-F02 | Low | Honey grade threshold constants not line-verified this session |
| HB-F03 | Low | Pollination sensitivity weights not re-read this session |

## HB-F01 (Low, corrected) - Chore capacity

- Where: `src/farmbench/engine/apiary-gates.ts#APIARY_CHORE_PHASE_CAP`.
- Fix: document the labour-capacity intent or scale with hired labour.
- Positive regression: the 9th chore in a phase reports the bound.
- Negative regression: 8 chores succeed.
- Correction (source-verified): `APIARY_CHORE_PHASE_CAP = 8` (`apiary-gates.ts:31`) is a **per-colony** counter (`choreCount` lives on each apiary entry), and it is a **soft** cap, not a rejection: the 9th chore succeeds, charges a once-per-colony-per-phase overtime entry (`apiaryChoreOvertimeCost`, 0.5 h at the loaded wage) and posts a `CHORE_CAP_EXCEEDED` notice (`src/farmbench/tools/livestock/registry-livestock-bees.ts:63-166`, `src/farmbench/engine/apiary-quality.ts:1035-1047`). The 30-colony figure is the apiary-wide colony cap (`apiary.json:8`), so the original comparison mixed scopes.
- Improved fix: document the cap as per-colony in the apiary guide, and charge overtime per excess chore (or scale hours with `choreCount - cap`) instead of once per phase - currently every chore past the cap in the same phase is free after the first overtime entry.
- Additional positive regression: the 10th chore in the same phase posts a second overtime charge or is rejected with a specific code.
- Additional negative regression: a colony with 8 chores pays no overtime.

## [INVALIDATED] HB-F02 - Honey grade thresholds (Low)

- Where: honey grade helpers (`apiary-quality.ts`/bees harvest path).
- Fix: verify 18.6/20/22% moisture, 90/80% purity and smoke taint index 55; no code change assumed.
- Positive regression: 22.5% moisture grades lower than 18%.
- Negative regression: A-grade honey keeps multiplier 1.0.
- Invalidated (source-verified): the thresholds are exactly as intended - A at moisture <= 18.6 and purity >= 90, B at <= 20 and >= 80, C at <= 22, else processing (`src/farmbench/engine/apiary-quality.ts:151-159`); multipliers 1 / 0.9 / 0.72 / 0.4 (`:164-169`); smoke-taint onset index 55 (`:51`) with grade downgrades above 8/25% taint (`:160-163`). They are consumed at harvest (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:258`) and sale (`registry-livestock-sales.ts:199`). No code change is needed.

## [INVALIDATED] HB-F03 - Pollination weights (Low)

- Where: `src/farmbench/engine/bees.ts#POLLINATION_EFFECT_SENSITIVITY`.
- Fix: verify each species weight; no code change assumed.
- Positive regression: pumpkin responds more than soybean.
- Negative regression: a non-host crop gets no pollination credit.
- Invalidated (source-verified): the weights are `strong: 1`, `fs25_boosted: 0.5`, `light: 0.25` (`src/farmbench/engine/bees.ts:603-609`), giving pumpkin 1, canola/sunflower 0.5, alfalfa 0.5 and soybean 0.25 (`:626-647`). One deviation from the prompt: **potato is not a pollination host** - `CROP_POLLINATION` has no potato row and the catalog row is `"pollination_effect": null` (`src/farmbench/catalog/data/crops/potato.json:71`), so `pollinationSensitivity('potato')` is 0, not the prompt's 0.5. The engine is consistent with the catalog; the prompt's potato figure is the error. Positive/negative regressions above already hold (pumpkin 1 > soybean 0.25; a non-host gets 0).

## New findings (enhancement pass)

None.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| HB-F01 | Corrected (Low) - per-colony soft cap with once-per-phase overtime |
| HB-F02 | Invalidated - thresholds verified exactly |
| HB-F03 | Invalidated - weights verified; potato is not a host in engine or catalog |

Counts: confirmed 0, corrected 1, invalidated 2, new 0.

Fix collision check: HB-F01's overtime change touches only the apiary chore counter; no other report in this batch proposes an apiary labour-cap change.

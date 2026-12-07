# Findings and fixes - honey bees

No runtime probe was run.

| ID | Severity | One line |
|---|---|---|
| HB-F01 | Low | Apiary chore cap (8/phase) is far below the 30-colony cap and the scaling rule is undocumented |
| HB-F02 | Low | Honey grade threshold constants not line-verified this session |
| HB-F03 | Low | Pollination sensitivity weights not re-read this session |

## HB-F01 - Chore capacity (Low)

- Where: `src/farmbench/engine/apiary-gates.ts#APIARY_CHORE_PHASE_CAP`.
- Fix: document the labour-capacity intent or scale with hired labour.
- Positive regression: the 9th chore in a phase reports the bound.
- Negative regression: 8 chores succeed.

## HB-F02 - Honey grade thresholds (Low)

- Where: honey grade helpers (`apiary-quality.ts`/bees harvest path).
- Fix: verify 18.6/20/22% moisture, 90/80% purity and smoke taint index 55; no code change assumed.
- Positive regression: 22.5% moisture grades lower than 18%.
- Negative regression: A-grade honey keeps multiplier 1.0.

## HB-F03 - Pollination weights (Low)

- Where: `src/farmbench/engine/bees.ts#POLLINATION_EFFECT_SENSITIVITY`.
- Fix: verify each species weight; no code change assumed.
- Positive regression: pumpkin responds more than soybean.
- Negative regression: a non-host crop gets no pollination credit.

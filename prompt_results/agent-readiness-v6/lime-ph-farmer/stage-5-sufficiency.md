# Stage 5 -- Sufficiency

`phQualityFactor` and `nutrientSufficiency` through `createAgronomySystem` into growth and
yield; read `get_nutrient_status` and `get_field_status`.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | status tools registered |
| Reachable | pass | `*` |
| Executed | pass | `createAgronomySystem` (`agronomy.ts:1209`) reads pH |
| Effective | pass | `phQualityFactor` (`soil.ts:737`) and `nutrientSufficiency` (`soil.ts:798`) consumed |
| Observable/recoverable | pass | nutrient status readout |
| Settled/durable | pass | persisted soil pH |
| Repeatable/economical | not verified | no run |

## Trace

- Engine: `phQualityFactor` (`src/farmbench/engine/soil.ts:737`),
  `nutrientSufficiency` (`:798`),
  `soilGradingQualityFactor` (`src/farmbench/engine/soil-grading.ts:533`),
  `createAgronomySystem` (`src/farmbench/engine/agronomy.ts:1209`).
- Distinction: class ceiling (`soilClassYieldMultiplier`), pH sufficiency
  (`phQualityFactor`) and lime staleness (`limeStalenessYieldFactor`, `soil-grading.ts:508`)
  are separate multiplicative terms (`soil-grading.ts:552`).
- Persisted state: `field.soil.ph`; production reads it.
- Source symbol: `src/farmbench/engine/soil.ts#phQualityFactor`,
  `#nutrientSufficiency`, `src/farmbench/engine/agronomy.ts#createAgronomySystem`.
- Evidence class: **source-verified**.

## Result

pH changes alter persisted soil and the production quality channel -- not only a
recommendation response. Fully functional at the source level.

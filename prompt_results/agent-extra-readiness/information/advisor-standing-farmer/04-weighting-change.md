# 04 — Weighting change

## Question

Does changing a standing band actually change the advice weighting, not just the displayed text?

## Result: no — only the displayed text and the echoed scalar change.

## Source chain

`STANDING_WEIGHT` (`src/farmbench/engine/advisories.ts:72`) is read only in `advisorAdvice` (`advisories.ts:104`). `advisorAdvice` is called only from `get_advice` (`src/farmbench/tools/registry/info-advice.ts:416`). The weight is written to:
- `appliedPrecisionBandCents` → only interpolated into `precisionNote` prose (`advisories.ts:107-121`);
- `standingWeight` → echoed as `appliedWeighting` in both `get_advice` branches (`info-advice.ts:431`, `:788`).

No other `src/` symbol reads `standingWeight`, `appliedPrecisionBandCents`, or `STANDING_WEIGHT`: `rg` across `src/` finds only the definition, the tool echo, and a journal-panel reader of the echoed `appliedWeighting` (`src/_astro/src/components/game/journal-panel.tsx:515`). It never reaches `adviceObservation`, `market-advice`, `field-work`, or `market-sale-paths`.

Both advice branches hard-code `standingEffect: 'none'` (`info-advice.ts:434`, `:799`), stating in the payload that the weight has no settlement effect.

## Runtime probe (seed 1)

`probes/probe-weighting-effect.seed1.ts` builds two otherwise identical states (same cash, day 120, same seed) with `debtCents 0` (good) vs `debtCents 6_000_000` over a `5_000_000` line (poor), then calls the same public tools:

| Observation | good | poor |
|---|---|---|
| `appliedWeighting` | 1 | 1.5 |
| `standing` | good | poor |
| advice `observation.value` | 556.7 | 556.7 |
| advice `observation.errorBand` | 144.75 | 144.75 |
| `costCents` | 15000 | 15000 |
| `standingEffect` | none | none |
| `get_field_status` hash | `24159885ad7df354` | `24159885ad7df354` |
| `plant_field` result hash | `bf6810b5a2b0f077` | `bf6810b5a2b0f077` |

The only difference between the two runs is the echoed `appliedWeighting`/`standing` fields (and the free-advice prose sentence).

## Fix

Make the weighting change a numeric advice term: multiply the published advice error band (or scale observation fidelity) by `STANDING_WEIGHT`, and have the price-signal decision rails consume that band. Replace the constant `standingEffect: 'none'` with the resulting effect. See `findings-and-fixes.md` F1 and F5.

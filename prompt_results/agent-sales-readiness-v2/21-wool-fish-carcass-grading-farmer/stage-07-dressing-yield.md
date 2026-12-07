# Stage 7 - Dressing yield

Under `--seed 1`, compare lots with different yields; the price gap must be real.

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Beef dressing share | `weightLb * 0.62 * priceFor('graded-carcass')` | `src/farmbench/tools/registry/markets.ts:1574-1581` | source-verified |
| Pork dressing share | `weightLb * 0.74 * priceFor('pork')` | `src/farmbench/tools/registry/markets.ts:1582-1586` | source-verified |
| Broiler dressing share | `weightLb * 0.72 * priceFor('meat-chicken')` | `src/farmbench/tools/registry/markets.ts:1587-1594` | source-verified |
| Missing weight | refusal with enabling tool | `src/farmbench/tools/registry/markets.ts:1528-1535` | source-verified |
| Named dressing-yield field | none found | grep `dressing` in `src/farmbench` | source-verified (absence) |

## Trace

Dressing yield is hard-coded as per-species shares inside the payout formula and does multiply
head value, so a heavier animal pays more. It is not a separate, observable variable and there
is no per-lot yield comparison surface. The `--seed 1` comparison was **not run** (no dispatcher
probe authorized), so the realised price gap is not re-probed.

## Verdict

Partially functional: arithmetic is real and source-verified, observability is missing (F21-4).

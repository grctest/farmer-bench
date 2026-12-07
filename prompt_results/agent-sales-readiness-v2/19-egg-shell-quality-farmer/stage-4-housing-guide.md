# Stage 4 — Housing guide

Question: find live callers of `HOUSING_GUIDE_MATRIX` and `eggPremiumMultiplier`; does guide
compliance pay?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Matrix | `housing.ts#HOUSING_GUIDE_MATRIX` (186-283) | freerange `eggPremiumMultiplier: 1.12`, others 1. | source-verified |
| Reader | `housing.ts#eggPremiumMultiplierFor` (297-299) | Returns the row value. | source-verified |
| Sale caller | `registry-livestock-sales.ts#eggHousingPremiumMultiplier` (284-298) | Resolves the producing herd's housing seam and returns the premium. | source-verified |
| Herd seam | `housing.ts#herdHousingSeams` (57) | Maps facility kind to `range`/`confinement`. | source-verified |
| Applied | `registry-livestock-sales.ts:630-633, 1108` | Multiplies base revenue. | source-verified |
| Other reader | `livestock-welfare.ts:120` | Welfare housing points from the same matrix. | source-verified |

## Trace

Guide compliance pays: a free-range layer flock earns the 1.12 premium on eggs, a confinement
flock earns 1.0. The premium is derived from the herd's persisted housing seam, not a caller
argument (`eggPremium` is explicitly ignored at `registry-livestock-sales.ts:411-433`).

## Verdict: Functional

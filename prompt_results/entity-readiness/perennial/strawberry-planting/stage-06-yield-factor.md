# Stage 06 - Yield factor mechanics

Verdict: **Fully functional** in source. Every documented term is present, reads persisted block state and reaches settlement.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `perennialQualityFactor` in field view (`observability.ts:580-586`); harvest returns `qualityFactor` (`perennial-blocks.ts:1101-1112`). |
| Reachable | pass | Pure function; neutral 1 without a block (`:1475-1478`). |
| Executed | pass | `harvestBlock` (`:1010`), `agronomy.ts:1796`, wrapper `:1612-1619`. |
| Effective | pass | Every term contributes (`:1479-1518`). |
| Observable | pass | Harvest data, field status, `get_perennial_status` history (`registry/perennial-blocks.ts:579-581`). |
| Settled | pass | Drives quantity/grade (`:1014-1033`); score persisted (`:649-689`). |
| Repeatable | pass | Deterministic noise (`:1510-1517`); bounded history (`:262`, `:685`, `:912-931`). |

## Term-by-term trace

| Term | Source | Evidence |
|---|---|---|
| base `0.25 + age/(bearingAgeYears * 1.5)` (age 1 -> 0.9167 for strawberry) | `perennial-blocks.ts:1479-1480` | source-verified |
| unpruned `x0.85` | `:1481-1487` | source-verified |
| overload `x(1 - min(0.25, (load - target) * 0.005))` only above target | `:1488-1491` | source-verified |
| frost injury `x(1 - min(0.5, injuryPct/100))` | `:1492-1497` | source-verified |
| stand disease via health factor (exactly 1 at health 1) | `:1498-1500`; `crop-quality.ts:2538-2544` | source-verified |
| biennial `x(1 - 0.05)` only when last real score > mean over non-advisory, non-skipped history (>= 2 entries) | `:1501-1509`; strawberry strength `:192` | source-verified |
| noise `x(0.97 + noise * 0.03)` | `:1510-1517` | source-verified |
| clamp `[0.6, 1.2]`, round 1e-3 | `:1518` | source-verified |
| history bounded to 4 | `:262`, `:685`, `:912-931` | source-verified |

## Consumers and persistence

- `harvestBlock` (`:1014-1030`, `:1034`).
- `agronomy.ts:1796`; Night stamp `:2036-2042`.
- Persisted inputs (`perennial-blocks.ts:35-92`).
- `recordBlockYield` guards (`:660`, `:664-671`, `:682`, `:685`).

## Findings

None specific to this stage. Double quality use is L-07.

## Not verified

- Numerical values on a live seed: **runtime not re-probed**.

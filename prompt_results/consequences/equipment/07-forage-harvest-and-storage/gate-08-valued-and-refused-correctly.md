# Gate 8 — Valued and refused correctly

Verdict: **Partially verified**.

| Outlet | Consumes persisted truth | Symbol | Evidence |
|---|---|---|---|
| Forage price | lot quality/moisture | `foragePriceFactor` (`engine/harvest.ts`) | source-verified (symbol) |
| Rain grade | persisted rain exposure | `forageGradeAfterRain` (`engine/harvest.ts`) | source-verified (symbol) |
| Bale quality | quality + baler calibration | `forageBaleQualityFactor` (`engine/forage.ts:889`) | source-verified |
| Sale block | moisture/quality | `forageLotSaleBlockReason` (`:325`) | source-verified |
| Implement resale | condition | `resaleValueAtCondition` (`engine/machinery.ts:488`) | source-verified |

Bypass attempts (caller grade/moisture relabel) were not executed; source indicates lots carry persisted truth rather than caller labels. No laundering was proven, and none is claimed closed without a run.

# Gate 8 — Valued and refused correctly

Verdict: **Partially verified**.

| Outlet | Consumes persisted truth | Symbol | Evidence |
|---|---|---|---|
| Grain/root sale gate | moisture/unit | `assertLotSaleable` (`engine/elevator.ts:456`) | source-verified |
| Sugar-beet grade | measured quality | `sugarBeetGradeForMeasuredQuality` (`engine/crop-quality.ts`) | source-verified (symbol) |
| Flower grade | persisted quality | `flowerLotGrade` (`engine/flower-quality.ts`) | source-verified (symbol) |
| Implement resale | condition | `resaleValueAtCondition` (`engine/machinery.ts:488`) | source-verified |

Bypass attempts (combine/mower fallback, caller grade) were not executed; no laundering is claimed closed without a run.

# Stage 7 — Nightly decay and shelf life

Verifies grade decay runs nightly from holding conditions and reaches price.

| Claim | Evidence | Class |
|---|---|---|
| Nightly decay from persisted conditions | `engine/crop-quality.ts#advanceStoredCropQuality:1019-1079` → `advanceFlowerQuality` with `holdingTemperatureC`/`holdingRhPct` | source-verified |
| Live Night caller | `advanceStoredCropQuality` called from `engine/agronomy.ts:1599` within the tick/labor night; `advancePostharvestNight` at `labor-system.ts:692` | source-verified |
| Monotonic downgrade | `flower-quality.ts:157-178` uses `Math.max(index, …)` and sets cull on vase-life exhaustion/damage ≥75 | source-verified |
| Decay reaches price | graded lot `grade`/`valueCents` rewritten (`:1066-1079`) → `settledLotPriceCents` grade haircut → cash | source-verified |
| Dated postharvest shelf life | `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7`, haircut 0.6 (`postharvest.ts:154,572-638`) | source-verified |

**Trace:** Night → `advanceStoredCropQuality` → `advanceFlowerQuality` → lot grade/value → sale quote. No caller can accelerate or reverse decay.
**Verdict:** PASS.

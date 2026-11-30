# Stage 3 — Settings

**Verdict:** Not functional via public dispatcher. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `field-work.ts#harvest_field:418-438` description lists five settings | advertised | source-verified |
| Reachable | `registry.ts:594-631` closed generated schema | **FAIL**: five keys absent from `input-schema-fallbacks.ts`/`registry.ts` | source-verified |
| Executed | `tool-validation.ts:59-68` via `dispatcher.ts:1291` | tuned call rejected before handler | source-verified |
| Effective | `registry-work-order-harvest.ts:354-395`; `harvest.ts#combineLossFromSettings:248` | unreachable with tuned values | source-verified |
| Observable | n/a | n/a | source-verified |
| Settled | untuned harvest still posts once | source-verified |
| Repeatable | blocked for tuned calls | source-verified |

## Complete trace

`cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm` are read by `registry-work-order-harvest.ts` and priced by `harvest.ts#combineLossFromSettings`, but none is in the schema vocabulary. The closed validation schema rejects them, so the persona cannot express its edge through the only public tool that accepts them. **V32-01 (High, escalated from Low)** is this stage's finding; the proposed fix is a declared `schemaWithExtraArgs` on `harvest_field` with bounds matching the handler.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`, `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`. Historical stage analysis above is retained; no runtime probe was run.

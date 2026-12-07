# Stage 7 - Interaction with the enterprise it serves

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Scoping | targets every herd with `housing !== 'range'`; optional linked herd | source-verified |
| Control Night | no asset/no power -> state unchanged | source-verified |
| Downstream read | health feeds welfare and mortality inputs | source-verified |
| Thermal outcome | not changed (VN-F01) | source-verified |

## Findings

- VN-F01: the enterprise's thermal state is not what the controller changes.

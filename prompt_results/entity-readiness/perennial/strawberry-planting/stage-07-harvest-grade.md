# Stage 7: Harvest and grade — `strawberry`

Verdict: **Fully functional (source-verified)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| grade bands 1/0.85/0.65 | `perennial-blocks.ts:502-512` | source-verified | PASS |
| FRUIT lot minted in-year | `perennial-blocks.ts:485`, `:514-527` | source-verified | PASS |
| history bounded to 4 | `perennial-blocks.ts#recordBlockYield:449-456`, `:166` | source-verified | PASS |
| advisory score validated 0–1 | `tools/registry/perennial-blocks.ts:407-418`; engine `:453` | source-verified | PASS — resolved |

**Trace/analysis:** an in-year `FRUIT-<fieldId>-<year>` lot is minted with the provisional flag; grade factors apply to the 14,000 lb × 110¢ band. Advisory records are distinguished from real years (`:435-443`), so they cannot consume the year's harvest. **ST-03** is a tool-boundary code-specificity issue, not a harvest defect.

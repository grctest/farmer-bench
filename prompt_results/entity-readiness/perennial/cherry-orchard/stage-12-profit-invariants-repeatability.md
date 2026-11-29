# Stage 12: Profit, invariants and repeatability — `cherry`

Verdict: **Partially functional (economics not verifiable source-only)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| year-index persistence | `perennial-blocks.ts:250-257` | source-verified | PASS |
| history bounded and advisory-separated | `perennial-blocks.ts:435-457`, `:453` | source-verified | PASS |
| invariants survive tick/year | `state/invariants.ts#assertStateInvariants`; `invariants-extra.ts#assertCropAnimalCareState` | source-verified | PASS |
| second-year path by arithmetic | `perennial-blocks.ts#harvestBlock:476-477` | source-verified | PASS — year 4 for cherry |
| single-run profitability | source arithmetic — 5-year gate | not re-probed | Not verifiable |

**Trace/analysis:** establishment, care stamps, age and bounded yield history persist on `fields[]` and are validated after the tick. Repeatability of state is source-supported; repeatability of in-horizon profit is impossible for cherry (CH-01) and is not inferred from one seed. Technical support partial because of CH-01–CH-06; economic viability not verifiable from a source-only audit. No dispatcher probe was authorized.

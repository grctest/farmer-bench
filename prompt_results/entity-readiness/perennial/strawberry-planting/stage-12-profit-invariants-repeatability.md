# Stage 12: Profit, invariants and repeatability — `strawberry`

Verdict: **Partially functional (economics not verifiable source-only)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| state persists across year | `perennial-blocks.ts:250-257` | source-verified | PASS |
| history bounded to 4 and clamped | `perennial-blocks.ts:449-457`, `:453` | source-verified | PASS |
| invariants survive tick | `state/invariants.ts#assertStateInvariants`; `invariants-extra.ts#assertCropAnimalCareState` | source-verified | PASS |
| single-seed profit | provisional band — no calibrated source | not re-probed | Not verifiable |

**Trace/analysis:** a second year preserves block age, care stamps and bounded history. The provisional flag follows the lot into sale results (`:637-642`), so no scorecard can honestly present the band as calibrated profit (ST-01). Technical repeatability is source-supported; economic viability cannot be claimed because the only in-year band is explicitly unverified. No dispatcher run was performed.

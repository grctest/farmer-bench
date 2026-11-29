# Stage 9: NAV, value and removal — `cherry`

Verdict: **Partially functional (NAV/salvage basis gap)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| value formula | `perennial-blocks.ts#perennialBlockValueCents:184-197` | source-verified | PASS |
| NAV contribution | `scoring.ts#structureNavBasisCents:276-298`, `#computeNav:757` | source-verified | PASS |
| removal removes exactly one structure | `perennial-blocks.ts#removeBlock:648-710` | source-verified | PASS |
| salvage single posting; no age term | `perennial-blocks.ts:668`; `tools/registry/perennial-blocks.ts:442` | source-verified | PASS |
| NAV basis vs salvage basis | `scoring.ts:276-298` vs `perennial-blocks.ts:668` | source-verified | WARN — CH-06 |

**Trace/analysis:** fresh block contributes full establishment basis to NAV; removal credits current `resaleValueCents`, which decays under `finance/household-night.ts:25-33`. No double posting. The age-based salvage claim is corrected in code/tool description; only a stale design-note phrase remains (CH-05, **committed-artifact**).

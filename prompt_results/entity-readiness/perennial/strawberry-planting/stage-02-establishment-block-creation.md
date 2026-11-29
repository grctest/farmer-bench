# Stage 2: Establishment and block creation — `strawberry`

Verdict: **Fully functional (source-verified)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| field/cash/product guards | `perennial-blocks.ts#establishBlock:216-246` | source-verified | PASS |
| block fields stamped | `perennial-blocks.ts:250-257` | source-verified | PASS |
| single equipment/cash posting | `perennial-blocks.ts:259-271` | source-verified | PASS |
| condition-100 structure | `perennial-blocks.ts:272-279` | source-verified | PASS |

**Trace:** a 600,000¢/ac block is created with empty history and a NAV-bearing structure; failures return before mutation. Establishment handler adds owner-hour gate (`tools/registry/perennial-blocks.ts:42-87`; absence disclosed `:89-107`) and consumes `crop_id` alias (`:203`). Night wear writes structure condition (`finance/household-night.ts:25-33`); `computeNav` (`scoring.ts:757`) consumes it. No runtime probe; no stage-specific finding.

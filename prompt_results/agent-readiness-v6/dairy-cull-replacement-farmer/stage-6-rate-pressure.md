# Stage 6 — Rate pressure

Verdict: **partially functional**
Evidence: source-verified.

## Question
Do replacement-rate/target calculations drive real decisions, or only advice?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/livestock-genetics.ts#replacementRate`, `#replacementTargetForHerd`; `DEFAULT_REPLACEMENT_RATES` (beef 0.15, dairy 0.3, sheep 0.2, swine 0.4) |
| Live callers | `src/farmbench/tools/livestock/registry-livestock-depth.ts:961`, `src/farmbench/tools/registry/foundation.ts:448` (status reads only) |
| Non-callers | no tick, cull or purchase decision reads the target |
| Observation | replacement target in herd status
| Ledger/NAV | none
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective **partial** (read-only advice); Observable pass; Settled n/a; Repeatable pass.

## Gap (DC-F4)
Replacement pressure is advisory: an agent must decide culling itself, and no engine path uses the rate to schedule or price replacement. This is acceptable for a benchmark that tests agent judgment, but it means the "replacement ladder" is not mechanized.

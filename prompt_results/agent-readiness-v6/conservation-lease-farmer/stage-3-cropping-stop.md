# Stage 3 — Cropping stop

Verdict: **partially functional**
Evidence: source-verified.

## Question
Do only conservation easements set `field.enterpriseUse` and stop agronomy/planting, and does partial-acre enrollment take the whole field or only enrolled acres out of production?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` (fields map around lines 250-260), `#croppingAcresForLandEnterprise` (36) |
| Agronomy gate | `src/farmbench/engine/agronomy.ts#cropFullyCommittedForField` (used at line 1249): crop development skips only when `field.enterpriseUse !== undefined` |
| Stamp rule | `enterpriseUse = 'conservation_easement'` only when `croppingAcresForLandEnterprise({acres, enrolledAcres}) <= 0`, i.e. every acre is committed |
| Hunting lease | never stamps `enterpriseUse` (no cropping restriction)
| Planting/harvest | planting is not gated by `enrolledAcres`; a partially enrolled field remains fully plantable and harvestable
| Persisted state | field `enrolledAcres`, optional `enterpriseUse`
| Invariant | `assertLandEnterpriseState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective **partial**; Observable pass; Settled pass; Repeatable pass.

## Gap (CL-2)
With `acres < field.acres` the field keeps cropping in full, so the agent is paid for conservation on acres it still farms. Fix in [findings-and-fixes.md](findings-and-fixes.md).

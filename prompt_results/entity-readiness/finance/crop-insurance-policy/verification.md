# Verification — crop insurance policy (re-run)

Parameters: seed `'3'`, ruleset `standard`, opening scenario default crop-year state, horizon 365 days + repeat year. No dispatcher probe authorized; runtime **not re-probed**. No `bun test`, full check chain or model provider was run.

| Check | Method | Result |
|---|---|---|
| Every claimed gap re-derived from current source | direct reads + grep of `src/farmbench/` | CI-01..CI-04 all reproduce |
| Symbols cited by prompt exist | direct reads | `createInsurancePolicy`, `indemnityCents`, `preventedPlantingCents`, `insurance-night.ts` present |
| Deadline wall current location | grep | moved to `engine/observe-alerts.ts#namedDeadlines`; RMA days published |
| Source files modified outside deliverables | n/a | none by this audit |
| Deliverables rewritten in exact folder | write | 12 files in `prompt_results/entity-readiness/finance/crop-insurance-policy/` |

Evidence labels: all material claims **source-verified** except the scripted-artifact scope note (**committed-artifact**). No claim is labeled runtime-probed. Findings removed as resolved: none.

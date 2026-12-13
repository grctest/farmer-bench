# Stage 1 - Identity, service ID and discovery

Verdict: **Partially functional.** A named adjuster descriptor exists and is exposed, but it is static; all behaviour is code-driven.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Adjuster service descriptor with a named adjuster | `src/farmbench/engine/insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE:71-94` | source-verified |
| Descriptor published by the status tool | `src/farmbench/tools/registry/observe.ts:1253` (`adjusterService`) | source-verified |
| Behaviour lives in the engine, not in a persona | `insurance-engine.ts` claim/settlement authorities | source-verified |
| Nine insurance tools registered exactly once | per-name grep: `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `get_insurance_status`, `get_non_crop_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy`, `claim_non_crop_loss` = 1 each | source-verified |
| No placeholder or shadow registration | no `placeholder: true` in `registry/insurance.ts`; `providerVisibleTools()` filters placeholders only | source-verified |
| Exported schemas include all entries | `registry.ts` spreads `insuranceToolEntries` into `orderedTools` once (`:174`) | source-verified |
| Descriptor has no state, capacity or standing | `INSURANCE_ADJUSTER_SERVICE` is a `const` object; `standingNeutral: true` | source-verified |

## Trace

Agent discovers `enroll_insurance` / `report_crop_loss` / `appeal_insurance_denial` / `get_insurance_status` through `TOOL_REGISTRY` -> `providerVisibleTools` -> `exportToolSchemas`. `get_insurance_status` returns `adjusterService`, `rmaDeadlines`, policies and non-crop policies.

## Notes

- The prompt says to flag a missing named person; the person now exists in source. The remaining gap is that the identity is display-only (INS-08).
- A policy record is never treated as the provider identity; the service descriptor is separate.

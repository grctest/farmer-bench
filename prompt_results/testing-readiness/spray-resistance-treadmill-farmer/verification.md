# Verification

## Mode

Source-only audit. No app, dispatcher probe, test suite, check chain or live
model provider was run. Seeded rolls (contamination 45%, rinsate detection
25%, drift exposure, resistance outcomes) were read from source, not observed.

## Sources read

Design docs: precision-agronomy, compliance-trade, crop-operations,
environmental-systems, community-welfare, tool-domains, scheduler, crops,
machinery-labor, scoring, simulation, design-decisions, error-model,
tool-catalog, tools, tool-plumbing, invariants, state-model, state-seams,
glossary, README.

Source:
- `src/farmbench/engine/pests.ts#projectResistanceTrajectory`
- `src/farmbench/engine/application-constraints.ts` (resistance math,
  label/stage/buffer/REI helpers)
- `src/farmbench/engine/agronomy.ts` (`fieldMoaResistance`, flags, call site)
- `src/farmbench/engine/sprayer-hygiene.ts` (mode map, register, changeover,
  contamination, clean, rinsate, notify, storage, efficacy, alerts)
- `src/farmbench/tools/registry/sprayer-hygiene.ts` (full)
- `src/farmbench/tools/work-order-label-checks.ts` (blocking taxonomy and
  gates)
- `src/farmbench/tools/registry-work-orders.ts` (changeover gate, label
  pipeline)
- `src/farmbench/tools/registry-work-order-activation.ts` (REI, PPE gates)
- `src/farmbench/engine/crop-interventions.ts` (coverage efficacy, complaint
  geometry, REI outcome)
- `src/farmbench/engine/crop-operations.ts` (`applySprayWorkOrder`,
  `applySprayWorkOrderCore`, weed stamp)
- `src/farmbench/engine/community.ts` (complaint kinds, standing delta,
  exposure, mirror into reputation)
- `src/farmbench/engine/safety.ts`, `safety-system.ts`, `labour-compliance.ts`
  (PPE profiles, allocation, hazard factor, buy, spray stock)
- `src/farmbench/engine/machinery-system.ts` (PPE on breakdown hazard)
- `src/farmbench/engine/labor-system.ts` (Night safety roll)
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` (contractor
  spray)

## What was verified vs not

| Claim | Status |
|---|---|
| Same-mode resistance accrues and feeds quality | Verified in source |
| Resistance reset on rotation (chemical map) | Verified in source |
| Mechanical stamp persists and is bounded | Verified in source |
| Changeover gate blocks creation without override | Verified |
| Changeover not re-checked at completion | Verified from code path |
| Contamination 45% roll only on override | Verified |
| Rinsate legal/illegal pricing and detection | Verified |
| Drift complaints move standing and reputation | Verified |
| REI blocks activation; PPE required for spray activation | Verified |
| PPE coverage scales hazard factor | Verified |
| Actual resistance values / season score impact | Not re-probed |

## Classification rules

- **Verified:** the exact path was read end to end.
- **Not re-probed:** anything needing execution or a seeded draw.
- **Medium** means the guard can be circumvented without a caller-visible
  error while the documented consequence is skipped; **Low** means the
  consequence is bounded, saturated or documentation-only.

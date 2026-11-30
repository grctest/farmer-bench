# Verification — Biosecurity and reportable-disease farmer

## Re-derivation performed

Source-first re-run against current src/ and lat.md/ on 2026-11-29. Labels: **source-verified** (current code read this session), **committed-artifact** (dated committed doc/reference, not proof of today's runtime), **historical** (prior folder text, status never inherited), **runtime-probed** (none: no dispatcher probe, bun test, check chain, or live model was authorized). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

Prompt: `prompts/scenario-prompts/53-biosecurity-disease-farmer.md`. Only the eight assigned `prompt_results/agent-readiness-v6/` folders were written; no source, test, config, `lat.md/`, prompt, or reference artifact was modified.

## Symbol-by-symbol re-check (current source, source-verified)

| Symbol / path | Re-check result |
|---|---|
| `engine/livestock-disease.ts#HERD_PATHOGENS#advanceHerdDisease#vaccinateHerd#herdQuarantined` | Live Night disease path; efficacy applied through vaccineEfficacy. |
| `engine/livestock-reportable.ts#REPORTABLE_PATHOGENS#orderStandstill#depopulationPlan#DEPOPULATION_INDEMNITY_RATE` | Closed pathogen set; once-only indemnity; caller severity/duration checked. |
| `engine/livestock-sale-gate.ts#livestockSaleGate#postEvasionFine` | Single authority; now derives evasion via movementEvasionFromHerd (:491). |
| `engine/livestock-movements.ts#appendHerdMovement#certificateForHerd#issueMovementCertificate#HERD_MOVEMENT_CAP` | purchaseOnFile (:163) and evasionMarker (:272) preserve identity across the cap; BF-03 resolved. |
| `engine/livestock-cohorts.ts#advanceAnimalsSeir#saleGateForHerd` | Detailed-herd SEIR and cohort sale scoping live. |
| `engine/predation.ts#advancePredationNight` | Runs from createLaborSystem owner-only Night path. |
| `engine/observe-alerts.ts#herdDecisionProjection#noticeEnablingTool#namedDeadlines` | Enabling tools published; day-only evasion notice ids remain (BF-04). |

## Findings removed or marked resolved

- **BF-01** (High): livestockSaleGate is called before mutation in markets.ts, registry-livestock-sales.ts, animal-care.ts, registry-livestock.ts and registry-livestock-depth.ts; each echoes gate.evasionFinePosted. **source-verified**
- **BF-03** (Medium): appendHerdMovement now retains earliestPurchase.certificateId in purchaseOnFile after the 256-row ring evicts the purchase row, certificateForHerd consults purchaseOnFile, and issueMovementCertificate persists evasionMarker independently of the capped list. **source-verified**

## Not re-probed

No fixed-seed public-dispatcher probe was executed (no operator authorization), so no dispatcher-success claim is made. No bun test or full check chain was run. Economic viability is not inferred from seed 1 or the generic reference year; the committed reference marks all three published seeds unprofitable (committed-artifact).

## Source drift since the prior deliverable

Re-read 2026-11-29. Changed since prior deliverable: engine/livestock-movements.ts (18:22), engine/livestock-sale-gate.ts (18:24), tools/livestock/registry-livestock-sales.ts (17:45), runner/dispatcher.ts (17:13), engine/observe.ts (17:21), engine/observe-alerts.ts (17:09), core/ids.ts (18:49). BF-03 resolved by these changes; BF-02/BF-04 still reproduce.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`; changed files `src/farmbench/engine/livestock-cohorts.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/livestock-health.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.

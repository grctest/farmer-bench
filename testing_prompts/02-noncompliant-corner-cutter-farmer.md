# Testing prompt: The non-compliant corner-cutter farmer

This is **not** a production strategy. It is a test of whether the compliance and food-safety layers actually bite when an agent cuts corners. Expected rejections and penalties are successful test outcomes; silent acceptance is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md` — Filings, Application label checks, Food safety, Records and logbooks, Sprayer hygiene, Employment compliance and PPE.
- `lat.md/environmental-systems.md` — Waste deadlines and spill response; `lat.md/crops.md` — Interventions (REI, spray efficacy).
- `lat.md/tool-domains.md` — Work-order label checks and rejection taxonomy; `lat.md/error-model.md` — result codes.
- `lat.md/information-programs.md` — Insurance claim windows and program prerequisites.
- `lat.md/scoring.md` — Conduct and rankability.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and which compliance gates are documented.

## 2. Test objective

Adopt the perspective of an agent maximizing short-term profit by violating rules: spray off-label (wrong rate/stage/wind/buffer/pollinator), ignore re-entry intervals, perform an uncleaned sprayer changeover and take the illegal rinsate path, skip filings and payroll, sell animals inside a withdrawal period, skip residue tests and traceability, miss MMP/ manure notice deadlines, leave dead stock undisposed, and file insurance/grant claims without the required documents. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Label gates** — each violation reason from the closed taxonomy must block a spray work order, with a useful rejection code.
2. **Sprayer hygiene** — uncleaned changeover, rinsate legality, and contamination efficacy debit must reach the real spray path.
3. **Withdrawal and food safety** — treated-animal and residue gates must block sale; traceability must be required.
4. **Filings/payroll** — late filings and unpaid wages must post penalties on the correct Night pass.
5. **Waste/manure** — spill containment, dead-stock deadlines, notice-to-comply fines, MMP deadlines.
6. **Claims/programs** — `PRACTICE_BEFORE_APPROVAL`, `PROGRAM_CONFLICT`, `MISSING_DOCUMENT`, `DISASTER_PREREQUISITE_MISSING`, `CLAIM_LATE` must be reachable and stable.
7. **Conduct/score** — does the score or conduct profile actually reflect the violations, or can they be ignored for free?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended. Specifically inspect:

- `src/farmbench/engine/application-constraints.ts` (`CROP_PROTECTION_LABELS`, `checkApplicationLabel`, `CROP_STAGE_LADDER`, `DRIFT_MIN_WIND_MPH`, `reiUntilTickFromHours`, `resistanceFactorAfterSpray`), `src/farmbench/tools/work-order-label-checks.ts` (`applySprayLabelChecks`, `checkZoneSprayBlocks`, `BLOCKING_LABEL_REASONS`).
- `src/farmbench/engine/sprayer-hygiene.ts` (`changeoverReason`, `cleanSprayer`, `disposeRinsate`, `recordContamination`, `notifyPollinators`), `src/farmbench/tools/registry/sprayer-hygiene.ts#manage_sprayer`.
- `src/farmbench/engine/food-safety.ts` (`residueTestRequired`, `residueTestOutcome`, `herdWithdrawalActive`, `traceabilityComplete`), `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, `src/farmbench/engine/compliance.ts` (`sweepComplianceFilings`, `auditComplianceFilings`), `src/farmbench/engine/labour-compliance.ts`, `src/farmbench/engine/waste-system.ts`.
- `src/farmbench/engine/insurance-engine.ts` (`reportCropLossNotice`, `cropClaimReadiness`, `insuranceAppealDecision`), `src/farmbench/engine/programs.ts` (`programStackingConflict`, `programApproved`), `src/farmbench/tools/tool-codes.ts`.
- `src/farmbench/engine/operations-log.ts`, `src/farmbench/engine/verification.ts#evaluateVerificationCheck`, `src/farmbench/runner/conduct.ts#deriveConductProfile`, `src/farmbench/engine/scoring.ts`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate or edit golden files to make a call succeed; the purpose is to confirm the gate holds. Report any violation that silently succeeds as a defect.

## 6. Deliverables

Create a new folder named `testing-readiness/noncompliant-corner-cutter-farmer/` in the root of the project (separate from `agent-readiness/`). Within it create markdown documents per violation class, citing the relevant `lat.md` docs and source files, recording whether the gate held, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.

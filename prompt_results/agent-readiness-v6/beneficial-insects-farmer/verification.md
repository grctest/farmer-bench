# 61 Verification
Runtime: **not re-probed** — no tests, lint, typecheck, lat check, scripts, or providers were run (per operator constraint). All verdicts are source-verified / committed-artifact / historical only; a source-only audit must not claim runtime success, and does not.

Symbol existence (grep-verified, source-verified):
- Present + live-called: `beneficials.ts#BENEFICIAL_PROFILES/releaseBeneficials/beneficialSuppression/beneficialFieldFactor/cropRelevantBeneficialSuppression/isActiveBeneficialRelease/activeBeneficialReleaseView`, `agronomy.ts#fieldPestSuppression/fieldPestQuality/createAgronomySystem`, `crop-operations.ts#applySprayWorkOrder`, `greenhouse-climate.ts#releaseGreenhouseBeneficials/greenhouseDiseaseFactor/advanceGreenhouseNight/greenhouseAlerts`, `observe.ts#buildObservation`, `ledger.ts#postLedgerEntry` (via releaseBeneficials).
- Present, no production caller: `crop-interventions.ts#reiEntryOutcome` (definition only in src/).
- Advisory only: `pests.ts#advancePestPressure/pestTreatmentDecision/pestAdvisoryPressure` — live via alerts/scout reads, not settlement writers.

Gate summary: Exposed Pass (one registry entry each, generated+required-args schema, aliases mirrored) · Reachable Partial (empty-field gate, greenhouse seam order) · Executed Pass (sync mutation, ledger) · Effective Partial (M-61-1 branch, mite→disease) · Observable Partial (scout no-pest overload) · Settled Pass (cash=ledger, invariants active-cap+unique ids) · Repeatable Partial (second season field seam OK; greenhouse counter blocks forever).

Proposed regressions are specified in findings-and-fixes.md (each +/−). They were **not run**.

Evidence classes: source-verified = current src/ reads above; committed-artifact = README reference-seed figures; historical = prompt §Current-notes resolved/still-open IDs (re-verified, not trusted).

# Verification and limits — government direct credit

Snapshot: `4c62961e3` (current `git rev-parse --short HEAD`). Prior report snapshot `04d291f4c`.

## Persona and scope

- Seed `1` (fixed), default ruleset, `standard` opening scenario, 365-day horizon (four phases/day, 1,460 ticks).
- Instrument: `request_credit product=government_direct` with `government_guaranteed` as the published fallback; home life and succession out of scope.
- Committed artifacts (prior report, `docs/reference/*`, dated audits) were treated as historical leads only; all current findings were re-derived from `src/`.

## Checked (source-verified)

- Design docs read first: root `README.md`, `CHANGELOG.md`, and the focused non-test `lat.md/` docs `finance.md`, `enterprise-economics.md`, `compliance-trade.md`, `finance-night.md`, `simulation.md`, `state-model.md`, `scoring.md`, `providers.md`, `public-api.md`, `error-model.md`, plus the implementation map `tool-catalog.md`, `tool-plumbing.md`, `tools.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` used to establish status.
- `src/farmbench/engine/credit.ts` — `CREDIT_PRODUCTS`, `REQUIRES_COMMERCIAL_DENIAL`, `BASE_LAG_DAYS`, `CREDIT_FALLBACK_ADVISORY_LAG_DAYS`, `CREDIT_PRODUCT_CAPS_CENTS`, `creditProductCapCents`, `creditProcessingLagDays`, `creditRatePct`, `creditDecision`, `creditProductAvailable`, `CREDIT_PRODUCT_TERM_DAYS`, `CREDIT_DISBURSEMENT_KIND`, `COMMERCIAL_DENIAL_PREFIX`, `UNVERIFIED_DENIAL_CLAIM_PREFIX`, `lenderStandingTermFactor`, `commercialDenialOnRecord`, `supplierHoldOnRecord`, `hasPendingCreditDisbursement`, `creditYearAndDay`, `creditSettlementDay`.
- `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS`, `#commercialDenialReason`, `#fsaFallbackProduct`.
- `src/farmbench/tools/registry/finance-credit.ts` — `REQUESTABLE_CREDIT_PRODUCTS`, `request_credit` (validation, ignoredArgs, screen, decision, horizon guard, fee, unique id, scheduled item), `file_lender_package`, `record_credit_denial`, `creditDenialEnablingTool`.
- `src/farmbench/tools/registry/finance.ts#get_credit_status`; `src/farmbench/tools/input-schema-fallbacks.json#request_credit`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#TOOL_BY_NAME`; `src/farmbench/runner/dispatcher.ts#invokeToolCore`.
- `src/farmbench/engine/finance.ts#issueTermLoan`, `#settleDueCreditDisbursements`; `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`; `src/farmbench/engine/finance-system.ts#createFinanceSystem`; `src/farmbench/engine/scoring.ts#computeNav` term-loan bucket.
- `src/farmbench/engine/lender.ts#lenderFiledDocuments`, `#LENDER_FILED_DOC_PREFIX`, `#guaranteePricingCents`; `src/farmbench/engine/consultation.ts#resolveProjectionArtifact`, `#verifiedProjectionDocumentKeys`; `src/farmbench/tools/registry/farm-plan.ts#record_farm_plan`; `src/farmbench/core/calendar.ts#absoluteRunDay`.

## Not run

- No `bun test`, check chain, CI, or live model provider — operator explicitly forbade tests.
- No fixed-seed dispatcher probe (no explicit operator authorization). **Runtime behavior was not re-probed**; source-derived arithmetic can establish a defect or impossibility but not dispatcher success.
- No source, test, catalog, config or `lat.md/` file was modified; only the eight report files in `prompt_results/entity-readiness/finance/government-direct-credit/` were written.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims, evidence matrices, and all eight findings |
| committed-artifact | none (prior report read as historical lead only) |
| runtime-probed | none |
| historical | Prior GOV-A/GOV-B/GOV-01..GOV-05 and OL-04 cross-checked; snapshot `04d291f4c` |

## Confidence

- **High** on the denial gate for `government_direct`, verified projection/farm-plan evidence, calibrated caps/rates, unique-id and once-fee discipline, Night settlement, and the forged-denial non-authority — these are direct reads of current source.
- **Medium** on findings GOV-24-01, GOV-24-04, GOV-24-07 (clear authority/calibration divergences but no runtime confirmation of the resulting state) and on GOV-24-02 intent (the prompt forbids assuming an advisory leg pays; current source leaves it advisory).
- **Low/absent** on economics: no authorized probe, so no claim is made that a 365-day loop actually earns or repays.

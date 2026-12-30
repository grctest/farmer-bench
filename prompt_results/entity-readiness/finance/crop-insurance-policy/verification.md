# Verification

## Method and evidence classes

- **Audit date:** 2026-12-29.
- **Evidence classes used:** `source-verified` for every factual claim in this report. No `runtime-probed` claim was made, and no `committed-artifact` was treated as current-state proof.
- **Runtime probe:** not performed. No fixed-seed public-dispatcher run was authorized; `bun test`, the full check chain and a live model provider were not run.
- **Static registry inspection:** the five exported tool schemas were read via a non-mutating `bun -e` import of `src/farmbench/tools/registry.ts#findTool` to check `required`/`allOf`/properties. This is schema inspection, not a simulation probe.
- **Intended fixed scenario (not executed):** seed `ci-audit-2026`, ruleset `standard`, default `buildStartingState`, 365-day year 0 + repeat year 1.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy` | yes | yes | yes | 9 |
| `src/farmbench/engine/insurance-engine.ts#indemnityCents` | yes | yes | yes | 18 |
| `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy` | yes | yes | yes | 5 |
| `src/farmbench/engine/insurance-engine.ts#preventedPlantingCents` | yes | yes | yes | 6 |
| `src/farmbench/engine/insurance-engine.ts#preventedPlantingCentsForCrop` | yes | yes | yes | 4 |
| `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` | yes | yes | yes | 3 |
| `src/farmbench/engine/insurance-engine.ts#cropClaimReadiness` | yes | yes | yes | 5 |
| `src/farmbench/engine/insurance-engine.ts#findInsuranceClaimDenial` | yes | yes | yes | 4 |
| `src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision` | yes | yes | yes | 4 |
| `src/farmbench/engine/calibrated-finance.ts#RMA_DEADLINES` | yes | yes | yes | 12 |
| `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES` | yes | yes | yes | 25 |
| `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | yes | yes | yes | 12 |
| `src/farmbench/engine/lender.ts#cropPolicyActiveFor` (via import) | yes | yes | yes | 5 |
| `src/farmbench/engine/lender.ts#COVENANT_CHECK_DAY` | yes | yes | yes | 17 |
| `src/farmbench/engine/lender.ts#COVENANT_THRESHOLDS` | yes | yes | yes | 12 |
| `src/farmbench/engine/lender.ts#lienSaleGuard` | yes | yes | yes | 41 |
| `src/farmbench/engine/reputation.ts#COUNTERPARTY` | yes | yes | yes | 129 |
| `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` | yes | yes | yes | 16 |
| `src/farmbench/engine/reputation.ts#reputationTermsMultiplier` | yes | yes | yes | 12 |
| `src/farmbench/engine/reputation.ts#reputationServiceFeeMultiplier` | yes | yes | yes | 12 |
| `src/farmbench/engine/reputation.ts#recordDefaultReputation` | yes | yes | yes | 5 |
| `src/farmbench/engine/options.ts#optionPremiumCentsPerUnit` | yes | yes | yes | 3 |
| `src/farmbench/engine/options.ts#shouldExerciseOption` | yes | yes | yes | 2 |
| `src/farmbench/engine/options.ts#settleOptionPosition` | yes | yes | yes | 5 |
| `src/farmbench/engine/markets.ts#ForwardMarketingContract` | yes | yes | yes | 12 |
| `src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE` | yes | yes | yes | 7 |
| `src/farmbench/engine/market-system.ts#futuresSettlementEntries` | yes | yes | yes | 9 |
| `src/farmbench/engine/negotiation.ts#createNegotiationSession` | yes | yes | yes | 3 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 9 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 517 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 42 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 29 |

## Tool schema verification (static)

- `enroll_insurance`: one entry, phase `M/A/E`, generated closed schema; `allOf.anyOf[0].required = ["crop"]` for every action (CI-07); properties include `premiumCents`, `salesClosingDay`, `acreageReportDay`, `premiumDueDay` (CI-09).
- `report_crop_loss`: one entry, phase `M/A/E`, generated closed schema; admits `policy_id`, `loss_day`, `reportedDay`, `documentsComplete`, `lot_id`.
- `claim_prevented_planting`: one entry, phase `M/A/E`; admits `policy_id`, `eventId`/`event`, `acres`, `guaranteeCentsPerAcre`, `factor`.
- `appeal_insurance_denial`: one entry, phase `M/A/E`; admits `policy_id`, `claimId`/`notice_id`, and echoes caller denial fields.
- `get_insurance_status`: one entry, phase `*`, read-only schema (paging/filter keys only).
- Duplicate tool names are rejected at `TOOL_REGISTRY` construction; no placeholder or shadow entries were found for these five names.

## `lat.md` references checked

| Reference | Resolved |
|---|---|
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/information-programs.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `README.md` | yes |
| `CHANGELOG.md` | yes |

All non-test `lat.md/*.md` files were read for the pass; `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

## Source files inspected

- `src/farmbench/engine/insurance-engine.ts`
- `src/farmbench/engine/insurance.ts`
- `src/farmbench/engine/calibrated-finance.ts`
- `src/farmbench/engine/finance/insurance-night.ts`
- `src/farmbench/engine/finance/obligations-night.ts`
- `src/farmbench/engine/finance/lending-night.ts`
- `src/farmbench/engine/finance-system.ts`
- `src/farmbench/engine/lender.ts`
- `src/farmbench/engine/reputation.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/state/invariants-insurance.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/tools/registry/insurance.ts`
- `src/farmbench/tools/registry/observe.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/scoring.ts`

## Commands run (non-mutating)

- `cat`/`sed`/`rg` static reads of the design docs and source files.
- `node -e` read of `src/farmbench/tools/input-schema-fallbacks.json` per-tool arg keys.
- `bun -e` import of `findTool` to print the five static exported schemas (no dispatcher/session/state tick).
- No tests, no build chain, no live provider, no state mutation.

## Summary

- Anchors checked: 36
- Missing anchors: 0
- Zero-caller anchors for the named crop-insurance helpers: 0 (all named helpers are called by a live handler/Night path; the inaccurate recompute path is noted in CI-13).
- Findings open: 12 (CI-05..CI-16); resolved prior: CI-01, CI-02; evidence gap: CI-03; reputation gap restated: CI-04/CI-08.
- Runtime status: **not probed**; report claims remain `source-verified` only.


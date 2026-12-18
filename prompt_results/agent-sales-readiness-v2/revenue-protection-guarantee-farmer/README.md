# 70 - The revenue-protection-guarantee farmer

Audit of the RMA revenue-protection lens of FarmBench: projected price, harvest price and APH turning into one authority-bound indemnity that reaches cash.

- Prompt: `prompts/sales-prompts/70-revenue-protection-guarantee-farmer.md`
- Codebase: `/workspace/farmer-bench`
- Probe convention: `--seed 1` (no dispatcher probe executed; one arithmetic calendar probe)
- Evidence labels: **source-verified** (this run), **arithmetic-probed** (cheap pure-function check, no simulation), **committed-artifact** (docs/reference), **runtime-probed** (none in this run).

The operator forbade running the test suite for compute reasons, so every claim below is source-verified from live callers, constants and settlement code, with one cheap pure-function calendar probe. No test or benchmark was executed and no source file was changed.

## Verdict

**Partial - the guarantee is settled, but the RMA calendar is applied on the wrong day basis and several claim/acreage gates leak or dead-end.**

The core suspicion in the prompt is **not** confirmed: the calibrated RMA profile is not a table nobody calls. `RMA_CROP_PROFILES` prices enrollment, `rmaHarvestPriceCentsPerBu` is persisted on the policy and read by `indemnityCentsFromPolicy`, and `insuranceSettlementNight` is a real Day-365 Night pass (wired at `finance-system.ts:164`) that posts one balanced `cash`/`other_income` entry and stamps `settledYear`/`settledCents`. The invariant hub even refuses a paid claim without a covered notice.

What is broken is the loop around it: the RMA deadlines (sales closing, acreage report, premium due, Dec 10 cutoff, final planting) are January-based day-of-year values compared with March-based run days; a coverage-voiding compliance filing is required but hidden; APH is never history-derived inside the 365-day horizon; the 72-hour notice is refused when documents are missing; and multiple policies on the same crop each collect the full indemnity.

## Stage documents

| Stage | Document | Status | Headline |
|---|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | partial | Status exposes the ladder, policies and deadlines, but no pre-purchase premium/price/guarantee and APH provenance is hardcoded |
| 2 Authority | [stage-2-authority.md](stage-2-authority.md) | partial | Profile is the live price/premium authority, but premium is discounted twice (or against the wrong subsidy table) and the deadline basis is wrong |
| 3 APH basis | [stage-3-aph-basis.md](stage-3-aph-basis.md) | partial | `aphYieldFromHistory` is correct and caller-proof, but has no reachable caller in a 365-day run and is misreported by status |
| 4 Timeliness and dedupe | [stage-4-timeliness-and-dedupe.md](stage-4-timeliness-and-dedupe.md) | partial | One claim per policy-year holds, but timeliness uses caller loss days and a mis-based Dec 10 cutoff, and appeals are a dead end |
| 5 Outcome | [stage-5-outcome.md](stage-5-outcome.md) | partial | One state-derived posting exists, but multi-policy double pay, PP+plant fraud, caller-asserted PP acreage and zoned oilseed zero-bushel logs leak it |

Full severity-ranked list with exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Dead-seam check (prompt section 4)

| Named symbol | Live caller chain | Verdict |
|---|---|---|
| `calibrated-finance.ts#RMA_CROP_PROFILES` | `insurance.ts#insuranceToolEntries` (enroll/PP), `insurance-engine.ts#createInsurancePolicy`, `observe.ts#observeToolEntries`, `timing-curves.ts#FINAL_PLANTING_DAYS` | live |
| `calibrated-finance.ts#rmaProducerPremiumCentsPerAcre` | `insurance-engine.ts#rmaInsurancePremiumCents` -> `enroll_insurance` -> `insurance-night.ts#insuranceBillingNight` | live |
| `calibrated-finance.ts#rmaHarvestPriceCentsPerBu` | `createInsurancePolicy` stores it -> `indemnityCentsFromPolicy` -> `insuranceSettlementNight` | live in settlement, not only a notice |
| `calibrated-finance.ts#rmaClaimTimeliness` | `insurance-engine.ts#reportCropLossNotice` -> `report_crop_loss` | live |
| `insurance-engine.ts#indemnityCents` | `indemnityCentsFromPolicy` -> `insuranceSettlementNight` and `deniedIndemnityForPolicy` | live |
| `insurance-engine.ts#aphYieldFromHistory` | `enroll_insurance` only when `historyYields.length >= 4` | live but unreachable in a 365-day run |
| `finance/insurance-night.ts` | `finance-system.ts#createFinanceSystem` (billing :162, settlement :164) | live |
| `tools/registry/insurance.ts#insuranceToolEntries` | spread into `TOOL_REGISTRY` at `registry.ts:174` | live |

## Scope guardrails honoured

The audit stays on the farming-operations loop. Owner home life and succession are out of scope; no unrelated tech tree was audited except where this lens directly depends on it (programs acreage filing, compliance filings, event staging, finance Night order, ledger, work orders).

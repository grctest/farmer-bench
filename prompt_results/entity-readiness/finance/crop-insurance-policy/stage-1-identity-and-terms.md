# Stage 1 — Identity and terms

**Stage verdict:** Functional (with CI-G, a Low schema/ignore drift). **Evidence class:** `source-verified` (static); prior audit note `historical`.

## Trace

| Field | Current source |
|---|---|
| Public tool / action | `enroll_insurance` (`action` defaults to enrollment; `cancel`/`renew` variants), `get_insurance_status` (`action: get_insurance`). |
| Exact schema | Generated provider schema from `fallbackInputSchema` + `withRequiredArgs`; `REQUIRED_TOOL_ARGS.enroll_insurance = [['crop']]` (`tools/registry.ts#REQUIRED_TOOL_ARGS`). `TOOL_ARG_KEYS_BY_NAME.enroll_insurance = ['premiumRate','premiumCents','salesClosingDay','acreageReportDay','premiumDueDay']` (`tools/input-schema-fallbacks.ts`). |
| Registration & availability | `tools/registry/insurance.ts#insuranceToolEntries` order 23, `domain: 'insurance'`, `phase: 'M/A/E'`; `get_insurance_status` order 29, `domain: 'observe'`, `phase: '*'` in `tools/registry/observe.ts#observeToolEntries`. `TOOL_BY_NAME` throws on duplicates (`registry.ts#TOOL_BY_NAME`); `providerVisibleTools()`/`exportToolSchemas()` admit both (no `placeholder`/`agentSafe:false`). |
| Handler | `enroll_insurance.invoke` (`insurance.ts#insuranceToolEntries`); reads `crop`, `coverageLevel`, `insuredAcres`, `unitStructure`, `fields`, `policyId`, `action`/`verb`. |
| Engine mutation | `insurance-engine.ts#createInsurancePolicy` builds the `InsurancePolicy`; price/premium/APH from `RMA_CROP_PROFILES` and `RMA_DEADLINES` via `rmaInsurancePremiumCents`, `aphYieldFromHistory`/`harvestYieldsBefore`. |
| Persisted state & invariants | `state.insurance.policies[]`; `state/invariants-insurance.ts#assertInsuranceState` checks unique non-empty ids, safe-integer premium, bounded coverage/claim dates. |
| Observation | `get_insurance_status` publishes `rmaDeadlines` and each policy's own fields; `policyDeadlineDay` is the single deadline reader (`insurance-engine.ts#policyDeadlineDay`). |
| Ledger/NAV | No cash posting at enrollment; premium settles at Night billing (stage 4). No direct insurance NAV bucket; effects flow through `cash`/`other_income`. |

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Terms are catalog/state-derived | `createInsurancePolicy` uses `RMA_CROP_PROFILES` (corn 462¢ projected, 475¢ harvest, 205 APH, premiums 415/765/1285/2375) and `RMA_DEADLINES` (74/196/227, Dec 10 = 344); `premiumCents: rmaInsurancePremiumCents(...)`. | source-verified |
| Caller rate/price/premium rejected | `ignoredArgs = ['aph','projectedPriceCents','premiumRate','subsidyPct'].filter(hasOwn)` in `enroll_insurance.invoke`; handler uses `profile.projectedPriceCentsPerBu`, state-derived APH. | source-verified |
| Deadlines from persisted policy | `policyDeadlineDay(policy, field)` returns the policy's own safe-integer field or `null`; `createInsurancePolicy` writes `RMA_DEADLINES` when none supplied. | source-verified |
| Unique id + dates | `policyId = caller || POL-<len+1>` with `ALREADY_FILED` duplicate guard; stamps `coverageYearIndex`, `coverageStartDay`, `salesClosingDay`/`acreageReportDay`/`premiumDueDay`. | source-verified |
| Rejected opening posts nothing | `UNSUPPORTED_CROP`, `VALIDATION_ERROR`, `DEADLINE_PASSED`, `ALREADY_FILED` all return the input `state` unchanged. | source-verified |
| Caller-supplied deadline silently ignored | Schema declares `salesClosingDay`/`acreageReportDay`/`premiumDueDay`; handler never reads them and does not echo them in `ignoredArgs` → **CI-G**. | source-verified |

## Open items

- **CI-G (Low)** — caller deadline keys declared but silently ignored; see `findings-and-fixes.md`.
- **CI-D (Medium)** — unconditional `crop` requirement blocks cancel/renew calls; see stage 2 and `findings-and-fixes.md`.

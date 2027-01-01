# Verification

Re-derived from current `src/farmbench` and `lat.md/` on **2026-12-29**. Evidence class: `source-verified` unless labelled otherwise. No fixed-seed dispatcher probe, season run, `bun test`, live provider or check chain was executed.

## 1. Source symbol anchors

| Anchor | File | Present | Exported | Current line | Notes | Class |
|---|---|---|---|---|---|---|
| `src/farmbench/engine/labour-compliance.ts#LABOUR_FILING_REQUIREMENTS` | yes | yes | yes | 52 | 3 requirements: min wage d60 (1500/d, 45,000 cap), pesticide d90 (2000/d, 60,000), guest worker d120 (2000/d, 50,000) | source-verified |
| `src/farmbench/engine/labour-compliance.ts#fileLabourFiling` | yes | yes | yes | 268 | immediate capped penalty, per-(filing,year) uniqueness, record id `LABOURFILING-<year>-<filingId>` | source-verified |
| `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight` | yes | yes | yes | 376 | follow-up + once-per-year unfiled charge (defect F-01) | source-verified |
| `src/farmbench/engine/labour-compliance.ts#labourFollowUpPenaltyCents` | yes | yes | yes | 41 | `min(cap, daily * LABOUR_FOLLOW_UP_DAYS(2))` | source-verified |
| `src/farmbench/engine/compliance-system.ts#compliancePenaltyCents` | yes | yes | yes | 6 | `min(cap, max(0, daysLate) * daily)` | source-verified |
| `src/farmbench/engine/labour-compliance.ts#PPE_PROFILES` | yes | yes | yes | 133 | 7 ids incl. respirator/gloves/goggles/hearing + applicator_respirator/cut_gloves/fall_harness | source-verified |
| `src/farmbench/engine/labour-compliance.ts#buyPPE` | yes | yes | yes | 487 | integer qty, line cap 12, cash debit, merge into line | source-verified |
| `src/farmbench/engine/labour-compliance.ts#ppeHazardFactor` | yes | yes | yes | 185 | strongest line scaled by coverage (`usablePPEQuantity / employed heads`) | source-verified |
| `src/farmbench/engine/labor.ts#settleWorkerPay` | yes | yes | yes | 402 | withholds only task-derived failed-critical pay | source-verified |
| `src/farmbench/engine/labor.ts#failedReviewWithholdingCents` | yes | yes | yes | 498 | only failed tasks not `reviewed_ok` | source-verified |
| `src/farmbench/engine/labour-management.ts#PAYROLL_DEADLINE_DAYS` | yes | yes | yes | 587 | `7` | source-verified |
| `src/farmbench/engine/labour-management.ts#payrollPenaltyCents` | yes | yes | yes | 785 | `round(wages * ((1.02^days)-1))` | source-verified |
| `src/farmbench/engine/labour-management.ts#workersCompPremiumCents` | yes | yes | yes | 801 | `round(payroll * 0.06)` | source-verified |
| `src/farmbench/engine/safety.ts#evaluateWorkSafety` | yes | yes | yes | 72 | certification gate (spray needs sprayer_applicator; pesticide_handling needs wps_handler) | source-verified |
| `src/farmbench/engine/safety.ts#safetyHazardRate` | yes | yes | yes | 21 | `safetyHazardRate = applyCertifiedDiscount(baseRate, certified)` | source-verified |
| `src/farmbench/engine/safety.ts#recordSafetyIncident` | yes | yes | yes | 159 | 5,000c incident cost, notice, count | source-verified |
| `src/farmbench/engine/safety-system.ts#safetyIncidentRate` | yes | yes | yes | 7 | `base*0.5(cert)*(1+fatigue/100)*clamp(ppeFactor,0.2,1)` | source-verified |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | yes | yes | yes | 601 | owner-only and hired paths both call `runNightDomainPasses` at Night | source-verified |
| `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | yes | no | — | 551 | internal; called at 665 (owner-only) and 1211 (hired) | source-verified |
| `src/farmbench/engine/labor-system.ts#rollInjury` | yes | no | — | 246 | internal; consumes `ppeStatus(state).factor` at 263/288 | source-verified |
| `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` | yes | yes | yes | 19 | unfiled branch uses the same marker as `advanceLabourComplianceNight` (dead in the default order) | source-verified |
| `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries` | yes | yes | yes | 19 | `pay_payroll` + `set_workers_comp` | source-verified |
| `src/farmbench/tools/registry/compliance.ts#complianceToolEntries` | yes | yes | yes | 941/972/1002 | `file_labour_compliance`, `buy_ppe`, `get_labour_compliance_status` | source-verified |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 5509 | assembles `labourComplianceView`, `cashFlow`, `deadlines`, notices | source-verified |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 150 | balanced double entry | source-verified |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 1408 | dual-basis NAV; no PPE asset bucket | source-verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 256 | cashCents == ledger cash; labour compliance caps in `invariants-extra` 460-489 | source-verified |
| `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS` | yes | yes | yes | — | referenced by current implementation notes; unrelated to this loop | source-verified |
| `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` | yes | yes | yes | — | referenced by current implementation notes; unrelated to this loop | source-verified |

`runNightDomainPasses` and `rollInjury` being module-private is expected (they are internal helpers); the prior report's "unexported = finding" rows are not re-raised.

## 2. Tool surface verification

Read-only introspection (`bun run` of `exportToolSchemas()` / `validateToolArgs()` / `TOOL_REGISTRY`; no simulation):

| Tool | Domain | Phase | Registered once | `available`/`prerequisite` | Provider schema keys (observed) | Validation of persona call |
|---|---|---|---|---|---|---|
| `file_labour_compliance` | compliance | M/A/E | yes (order 96) | none | `action`, `filing_id`, plus generated domain union (`filingId` absent from schema, alias folded) | provider schema accepts `filing_id`; `filingId` also validates through `normalizeToolArgKeys` (`ok:true`) |
| `buy_ppe` | compliance | M/A/E | yes (order 97) | none | `action`, `ppe_id`, `quantity`, plus generated union | `ppe_id` + `quantity` validate; `quantity:3.5` passes the boundary schema and is rejected in the handler as `VALIDATION_ERROR` |
| `get_labour_compliance_status` | compliance | `*` | yes (order 98) | none | `action` | `ok:true` |
| `pay_payroll` | labor | M/A/E | yes (order 49.9) | none | `action`, `amountCents`, `amount_cents`, plus generated union | both `amountCents` and `amount_cents` validate; `{}` validates (defaults to full bill) |
| `get_safety_status` | observe | `*` | yes (order 56) | none | generated union | read-only |
| `get_upcoming_obligations` | finance | `*` | yes (order 26.5) | none | hand-written schema (`horizonDays`/`horizon_days`, `dry_run`) | read-only |
| `get_observation` | observe | `*` | yes (order 0) | none | generated union | read-only |

- No shadow registration, no duplicate names, no alias entries colliding with these seven.
- No phase/domain/state gate hides any of the seven at the opening state.
- The exported mutation schemas are domain-wide migration contracts (a known shared design), so unrelated keys validate; the handler is the authority for `isLabourFilingId`, integer `quantity` and integer `amountCents`.

## 3. Registration → dispatch → engine chain

| Step | Symbol | Class |
|---|---|---|
| Registry assembly | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Provider view | `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState` | source-verified |
| Arg normalization | `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | source-verified |
| Boundary validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | `complianceToolEntries` (file/buy/status), `laborPayrollToolEntries` (pay_payroll), `observeToolEntries` (get_safety_status, get_observation), `financeToolEntries` (get_upcoming_obligations) | source-verified |
| Engine mutation | `fileLabourFiling`, `buyPPE`, `pay_payroll` inline, `advanceLabourComplianceNight` | source-verified |
| Night caller | `createLaborSystem` → `runNightDomainPasses` → `advanceLabourComplianceNight`; `createFinanceSystem` → `payrollPenaltyNight` | source-verified |
| Observation | `#buildObservation`, `#labourComplianceObservation`, `#namedDeadlines`, `#upcomingObligationItems` | source-verified |
| Ledger/NAV | `#postLedgerEntry`, `#accountBalanceCents`, `#computeNav` | source-verified |
| Invariants | `src/farmbench/engine/state/invariants-extra.ts` lines 460-489 | source-verified |

## 4. Re-check of the prior re-audit guard

| Prior item | Status now | Where |
|---|---|---|
| "None confirmed resolved" | still true; no resolved row exists | — |
| Still-open High F1 — unfiled obligation charged once then frozen | **open and re-verified** | `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight` (376, marker loop 425-480); plus seam-gating at 377-379 | source-verified |

## 5. Evidence log

1. Read `lat.md/compliance-trade.md`, `machinery-labor.md`, `environmental-systems.md`, `finance.md`, `finance-night.md`, `community-welfare.md`, `scoring.md`, `scheduler.md`, `tool-catalog.md`, `tool-plumbing.md`, `validity-evidence.md`; `README.md`; `CHANGELOG.md`.
2. Read `src/farmbench/engine/labour-compliance.ts` (full), `compliance-system.ts` (penalty), `compliance.ts` (sweep + requirements), `labor.ts` (settle/withholding), `labour-management.ts` (payroll constants), `safety.ts`, `safety-system.ts`, `labor-system.ts` (injury/payroll/Night pass), `finance/payroll-night.ts` (full), `finance-system.ts` (order), `tools/registry/compliance.ts` (941-1060), `tools/registry/labor-payroll.ts` (full), `tools/registry/observe.ts` (get_safety_status), `observe-alerts.ts` (named deadlines, labour compliance observation, notice maps), `observe-views.ts` (crew readiness PPE, deadlines), `state/invariants-extra.ts` (460-489).
3. Ran no builds, no tests, no probes.

## Implementation verification (2026-12-31)

All six findings were re-derived against current source, fixed, and verified with targeted commands.

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/v6-labor-compliance-farmer.test.ts` | **PASS** — 7 tests, 34 assertions (F-01 x2, F-02, F-03, F-04 x2, F-06). |
| `timeout 180 bun test tests/unit/v6-workforce-compliance.test.ts -t "never-filed"` | **PASS** — 1 test (cumulative accrual now asserted). |
| `timeout 180 bun test tests/unit/v6-finance-lease-insurance.test.ts` | F-05 single-owner test **PASS**; 2 pre-existing unrelated failures (`operating-line repayment is clamped to available cash`, honey-withdrawal counterparty check). |
| `timeout 180 bun test tests/unit/engine/labour-compliance-safety.test.ts` | **PASS** — 5 tests. |
| `timeout 180 bun test tests/unit/engine/compliance-year-growth.test.ts` | **PASS** — 2 tests (including unfiled labour accrual across year boundary). |
| `timeout 180 bunx biome check <8 touched files>` | **PASS** — 0 errors, 8 pre-existing warnings. |
| `timeout 180 bun run lat-coverage` | Exit 1 on pre-existing repo-wide duplicate-target/unanchored-test debt; no reported issue in the edited `compliance-trade`/`finance-night` sections. |

### Source changes verified

- `src/farmbench/engine/labour-compliance.ts` — `advanceLabourComplianceNight` (no seam early-return, cumulative obligation delta, year-scoped follow-up, prior-obligation-aware follow-up, `changed` no-op guard), `labourFilingAnnualLiabilityCents` (single preview authority), `fileLabourFiling` (`recordId` echo).
- `src/farmbench/tools/registry/compliance.ts` — `recordId` in `file_labour_compliance` data; `get_labour_compliance_status` previews pass prior charged cents.
- `src/farmbench/tools/registry/observe.ts` — `get_safety_status` worker injury/illness/comp fields and notice filter.
- `src/farmbench/engine/finance/payroll-night.ts` — unfiled-obligation loop removed (single owner).
- `src/farmbench/engine/observe-alerts.ts` — `LABOUR_FILING_OVERDUE` counted and mapped to `file_labour_compliance`.
- `lat.md/compliance-trade.md`, `lat.md/finance-night.md` — corrected descriptions of the implemented penalty behaviour.
- `tests/unit/v6-labor-compliance-farmer.test.ts` — new regression suite; `tests/unit/v6-workforce-compliance.test.ts`, `tests/unit/v6-finance-lease-insurance.test.ts` — stale assertions updated to the corrected contract.

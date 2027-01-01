# Stage 1 — Orientation

**Goal:** before any deadline, the agent can read filing requirements, due days, filed records, PPE stock, hazard factor, wages payable, the payroll deadline and injury notices.

**Stage status: Partially functional** — all four orientation reads exist and are exposed/reachable; `get_safety_status` omits injury/comp state and injury notices (F-03), and none of the four is a hard gate to action.

> **Post-remediation (2026-12-31): Fully functional.** `get_safety_status` now publishes per-worker injury/illness, workers-comp state, a premium/claims summary and `WORKER_ILLNESS` notices (F-03 implemented and verified). The original audit text is preserved above.

## Public surface

| Tool / action | Domain / phase | Schema (observed) | Registration | Availability predicate |
|---|---|---|---|---|
| `get_labour_compliance_status` (action `get_labour_compliance_status`) | compliance / `*` | `action` only (read tool) | `complianceToolEntries` order 98 (`tools/registry/compliance.ts:1002`) | `isAgentAdmitted` only (no `available`/`prerequisite`) |
| `get_safety_status` (action `get_safety`) | observe / `*` | generated domain union incl. `PPE`, `ppe`, `ppeStock`, `heatFactor`, `strainFactor` | `observeToolEntries` order 56 (`tools/registry/observe.ts:1548`) | `isAgentAdmitted` only |
| `get_upcoming_obligations` (action `get_obligations`) | finance / `*` | hand-written: `horizonDays`/`horizon_days` int 1..365, `dry_run`; `readOnly: true` | `financeToolEntries` order 26.5 (`tools/registry/finance.ts:1192`) | `isAgentAdmitted` only |
| `get_observation` (action `get`) | observe / `*` | generated domain union | `observeToolEntries` order 0 (`tools/registry/observe.ts:328`) | `isAgentAdmitted` only |

## End-to-end trace

| Gate | What exists | Exact symbol | Class |
|---|---|---|---|
| Exposed | one registry entry each; correct domain/phase; provider-visible; no placeholder; no shadow | `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas` | source-verified |
| Reachable | no phase, domain, capacity, cash or certification gate; all four available at opening in every interactive phase | `availableToolsForState` (`tools/registry.ts:1092`) | source-verified |
| Executed | read-only handlers return state unchanged | handlers at `compliance.ts:1002`, `observe.ts:1548`, `finance.ts:1192`, `observe.ts:328` | source-verified |
| Filing requirements + due days | `LABOUR_FILING_REQUIREMENTS` (3 rows) emitted by `get_labour_compliance_status`; the same rows become `labour_filing:<id>:<year>` `DeadlineObservation`s inside 60 days | `labour-compliance.ts:52`; `observe-alerts.ts:1115-1132` (`namedDeadlines`) → `get_observation.deadlines` | source-verified |
| Filed records | `filings` (id, filingId, yearIndex, filedDay, lateDays, penaltyCents, penalizedYears) | `get_labour_compliance_status` data; `labour-compliance.ts:86-94` | source-verified |
| PPE stock / hazard factor | `ppe`, `ppeAllocation` (`ppeStatus`), `ppeHazardFactor` | `labour-compliance.ts:232`, `:185`; `compliance.ts:1017-1019` | source-verified |
| Wages payable + payroll deadline | `upcomingObligationItems` yields `payroll-deadline` (dueDay = first accrual day, amount = wages) and `payroll-now` once overdue; horizon-bounded | `finance/obligations-night.ts:99-125`; `finance.ts:1192` | source-verified |
| Payroll penalty disclosure | `labourComplianceObservation.assessedPenaltyCents`, `lastPenaltyNight`, `penaltyNoticeCount`, `unfiledMarkers`, `unfiledForms`, `chargedCents` | `observe-alerts.ts:5482` → `buildObservation.labourComplianceView` | source-verified |
| Injury notices | `WORKER_INJURY` / `WORKER_COMP_CLAIM` / `WORKER_ILLNESS` are in `state.notices` and surface in `get_notices` (`observe.ts:532`) and `get_observation.notices` (100-cap, actionable+passive). **They are excluded from `get_safety_status.recentNotices`.** | `observe.ts:1571-1580` filter; `observe-alerts.ts:5673,5700` enabling-tool map | source-verified |
| Alert / deadline enabling tool | `labour_filing` deadline names `file_labour_compliance`; `unfiledForms[].enablingTool` is `file_labour_compliance`; `PAYROLL_NOW` names `pay_payroll` | `observe-alerts.ts:1129-1131`, `:5531`, `:5668` | source-verified |
| Ledger / NAV | none (read-only) | — | source-verified |
| Invariants | reads do not mutate; `assertStateInvariants` requires `finance.cashCents == ledger cash` | `state/invariants.ts:256,286` | source-verified |

## What the persona sees on day 1

- `get_labour_compliance_status`: requirements (min-wage d60, pesticide d90, guest-worker d120) with daily penalty and cap, `liabilityPreviews` (lateDays 0, annualLiabilityCents 0), empty filings, empty PPE, `ppeHazardFactor: 1`, `unfiledMarkers: []`.
- `get_safety_status`: `hazards` count, `ppeStock` 0, `ppe.factor` 1, `heatFactor` (from `weatherForRunDay`), `strainExposure`, required certifications, workers with earned certs, 4 filtered notice codes. **No worker injury/illness/comp state.**
- `get_upcoming_obligations(horizonDays)`: `deadlines` includes labour filings only via `get_observation` (not here — this tool's `upcomingNamedDeadlines` covers FSA, line, loan, etc., not labour filings); `items` includes `payroll-deadline` once wages are payable. `get_observation.deadlines` includes the labour filing deadlines within 60 days.
- `get_observation`: `labourComplianceView`, `cashFlow` payable wall (from `upcomingObligationItems`), `deadlines` (incl. `labour_filing`), `notices` (incl. injury notices), `readiness.crew[].ppeFactor/ppeStocked`.

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| Four orientation tools registered exactly once and provider-visible | pass | source-verified |
| Phase/domain reachability at opening | pass (all phase `*`) | source-verified |
| Filing requirements, due days, caps visible before deadline | pass (`get_labour_compliance_status`, `get_observation.deadlines`) | source-verified |
| Filed records and late-day history visible | pass (`filings[]`) | source-verified |
| PPE stock + hazard factor visible | pass (`ppe`, `ppeAllocation`, `ppeHazardFactor`, `readiness.crew`) | source-verified |
| Wages payable + payroll deadline visible before due | pass via `get_upcoming_obligations` (`payroll-deadline`); not in `get_labour_compliance_status` | source-verified |
| Injury notices visible before a deadline | **partial** — in `get_notices`/`get_observation`, not in `get_safety_status` (F-03) | source-verified |
| Recovery/enabling tool disclosed | pass (`file_labour_compliance`, `pay_payroll`, `rest_worker`, `verify_task`, `buy_ppe`) | source-verified |
| Runtime behaviour probed | no | — |

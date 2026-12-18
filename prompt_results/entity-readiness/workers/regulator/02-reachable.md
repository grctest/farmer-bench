# Stage 2 — Reachable (discovery and interaction)

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks,
capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without
hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Discovery via read tool | `get_reputation` (community.ts 423–484) returns registry with `regulator`, or one record for `counterparty_id: 'regulator'`; `reputationReport` (reputation.ts 461–490) sorts all keys | source-verified |
| Discovery via observation | `observe-views.ts:6055` `regulatorStanding: regulatorStandingView(state)`; `observe.ts:2867–2874, 4584–4586` | source-verified |
| Interaction tool for compliance event | `file_report` — compliance.ts tool registry 479–693, phase `M/A/E`, no `available`/`prerequisite` gate | source-verified |
| `report_type` accepted at provider boundary | `registry.ts#fallbackInputSchema` (435–465) + `mutationToolArgKeys` (392–413): description names `report_type`, so it is kept; committed `docs/reference/tools/compliance.json:285` lists `report_type` | source-verified + committed-artifact |
| `report_type` accepted at dispatch boundary | `registry.ts#VALIDATION_ARG_KEYS` (638–653) includes `ALL_TOOL_ARG_KEYS` which contains `report_type`; `registry-types.ts#TOOL_ARG_ALIASES` (270+) has no `report_type` collapse | source-verified |
| Other regulator-adjacent enabling tools | `get_nmp_status` (compliance.ts 694–749) publishes `requirements: complianceRequirements(state)` including filing and inspection rows | source-verified |
| No hidden cash/certification gate on filing | `file_report` named-requirement branch (compliance.ts 554–627) derives `filedDay` from `state.clock.day`, never from caller; only the legacy penalty branch checks cash (655–664) and is unreachable (see REG-04) | source-verified |
| Caller-forged values refused/ignored | `file_report` ignores supplied `filedDay`, `daysLate`, `dailyPenaltyCents`, `capCents` (echoed as `ignoredArgs` at 632–636); `reputationBand`/`reputationPriceMultiplier` clamp scores | source-verified |
| Unfiled requirements disclosed | `compliance.ts#complianceRequirements` (919–1061) produces `{kind, dueDay, status, enablingTool, recordId}` rows from persisted records | source-verified |

## Complete trace

- **Public tool/action + schema:** `file_report(report_type, year_index?, applicationDay?, ...)`,
  `get_reputation(counterparty_id?)`, `get_nmp_status(year_index?)`. All are generated closed
  schemas; `file_report` provider keys include `report_type` (source-verified via
  `mutationToolArgKeys` + committed schema artifact), dispatch schema via `validationSchemaFor`
  (`registry.ts:260–279`).
- **Registration and availability predicate:** `complianceToolEntries` order 34 (`file_report`),
  order 40 (`get_nmp_status`); `communityToolEntries` order 83 (`get_reputation`), phase `'*'`.
  `availableToolsForState` (1054–1088) admits all three at opening: no `prerequisite` domain,
  no livestock gate, no external-labor gate, no cash precondition before the handler.
- **Handler:** `compliance.ts#file_report.invoke` reads `report_type`/`reportType` (491–493) and
  routes to NMP, application-records, MMP, construction-review, or a named compliance requirement
  (554–627). `community.ts#get_reputation.invoke` (429–484) returns the regulator record/band.
- **Engine mutation:** filing writes `filed:<id>:<day>` and (for acreage) `filed:acreage_report:<year>:<day>`
  into `state.programsState.applications` (compliance.ts 595–605); no reputation write occurs at
  filing time — the regulator hit is posted later by the Night sweep (see 03-executed.md).
- **Scheduler/Night caller:** `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`
  calls `sweepComplianceFilings` (120), `auditComplianceFilings` (125), `sweepMmpDeadlines` (126).
- **Persisted state and invariants:** `state.programsState.applications`, `state.reputation.counterparties`,
  `state.extendedSystems.compliance.filings/violations`; validated by `assertStateInvariants`
  (tick.ts 116–118; invariants.ts 194) and `assertReputation`.
- **Observation/alert:** `get_nmp_status` publishes requirements; `buildObservation` publishes
  `regulatorStanding` with `filings`, `openViolations` and `nextEnablingTool`.
- **Ledger/NAV settlement:** filing itself posts no cash in the reachable branch; late/missed
  filings post `fines`/`cash` at Night (`compliance.ts:401–436`).
- **Exact source symbols:** `availableToolsForState`, `file_report`, `get_reputation`,
  `get_nmp_status`, `complianceRequirements`, `fallbackInputSchema`, `VALIDATION_ARG_KEYS`.

## Assessment

**Pass.** The agent can discover the regulator through `get_reputation`/`get_nmp_status`/
`observation.regulatorStanding` and can initiate the documented compliance interaction with
`file_report`. There is no hidden state, cash, certification or capacity gate on discovery or
filing; caller-supplied dates/penalties are ignored. The provider/dispatch boundary does admit
`report_type` in current source — the historical "cannot receive report_type" half of REG-04 is
**resolved** (see verification.md). The remaining half (unknown type silently succeeds) is REG-04.

## Resolved since prior audit

- REG-04 boundary half: current `fallbackInputSchema` + `VALIDATION_ARG_KEYS` admit `report_type`;
  committed `docs/reference/tools/compliance.json` corroborates. Not re-reported as an exposure defect.

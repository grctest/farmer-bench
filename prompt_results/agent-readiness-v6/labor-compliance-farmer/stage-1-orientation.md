# Stage 1 — Orientation

**Stage verdict: Fully functional.** Before any deadline, the agent can read filing requirements and due days, filed records, PPE stock and hazard factor, wages payable and payroll deadline, and the relevant notices/alerts through the public read tools. No hidden caller-forged value is needed to reach this state.

**Basis:** standard ruleset, default opening scenario, 365-day horizon; seed `42` is a historical lead only; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Status |
|---|---|---|---|
| `get_labour_compliance_status` registered once, compliance domain, phase `*` | `src/farmbench/tools/registry/compliance.ts#complianceToolEntries` (991–1037) | source-verified | pass |
| Tool discloses requirements, due days, filings, PPE lines/allocation, hazard factor, unfiled markers, charged cents and annual liability previews | `compliance.ts` (997–1035); `engine/labour-compliance.ts#LABOUR_FILING_REQUIREMENTS` (52–74), `#ppeStatus` (232–251), `#labourFilingAnnualLiabilityCents` (254–265) | source-verified | pass (preview defect → LC-4) |
| `get_safety_status` registered once, phase `*`, discloses PPE, heat/strain exposure and required certifications | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (1443–1501); `engine/safety.ts#SAFETY_CERTIFICATIONS` (62–67) | source-verified | pass |
| `get_upcoming_obligations` exposes wages payable with a payroll deadline inside the horizon | `tools/registry/finance.ts#financeToolEntries` (1128–1193); `engine/finance/obligations-night.ts#upcomingObligationItems` (66–125) | source-verified | pass |
| `get_observation` registered once, phase `*`, publishes deadlines, notices and opportunities | `tools/registry/observe.ts` (316); `engine/observe.ts#buildObservation`; `engine/observe-alerts.ts` (894–922) | source-verified | pass |
| Filing deadlines and payroll deadline are published before they lapse with enabling tools | `observe-alerts.ts#deadlineObservation` (894–912 → `file_labour_compliance`; 913–922 → `pay_payroll`) | source-verified | pass |
| Safety/PPE lever is perceivable by a text-only agent | `engine/profit-opportunities.ts` (411–414, 702, 782, 951); `engine/observe.ts#buildObservation` (740–744) | source-verified | pass |
| Single authoritative registry; duplicates throw; aliases unified | `tools/registry.ts#TOOL_REGISTRY` (844–905), `#TOOL_BY_NAME` (908–917), `#providerVisibleTools` (968–970), `#exportToolSchemas` (1157–1179) | source-verified | pass |
| No shadow registration of the four orientation reads | direct grep of `src/farmbench/tools` shows one `name:` entry each | source-verified | pass |
| Pre-deadline injury notices visible (a separate persona's concern) are not required for filing observability; `get_safety_status` recent-notice filter excludes `WORKER_INJURY`/`WORKER_COMP_CLAIM` | `observe.ts` (1488–1496) | source-verified | noted, out of scope |

## Complete trace

**Public tool / action + exact schema.** `get_labour_compliance_status` (`action:'get_labour_compliance_status'`, order 98, phase `*`, generated schema keys `['action']` in `tools/input-schema-fallbacks.json#tools`). `get_safety_status` (`action:'get_safety'`, order 56, phase `*`). `get_upcoming_obligations` (`action:'get_obligations'`, order 26.5, phase `*`, closed schema admitting `horizonDays` / `horizon_days` integer 1–365 and `dry_run`). `get_observation` (`action` per tool, order 0, phase `*`). Source-verified.

**Registration and availability predicate.** All four are provider-visible (`registry.ts#isAgentAdmitted` 962–964; `#providerVisibleTools` 968–970) and phase-admitted via `#TOOLS_BY_PHASE` (983–999). `availableToolsForState` (1054–1088) applies no domain prerequisite to these reads, and the livestock-only gate does not include them, so they are available in the opening owner-only state. Source-verified.

**Handler.** `compliance.ts` 997–1035; `observe.ts` 1452–1498 and 316+; `finance.ts` 1153–1191. All are read-only and return the input `state` unchanged. Source-verified.

**Engine mutation.** None — read-only projections only; the filing/PPE/payroll mutation seams are traced in stages 2–5. Source-verified.

**Scheduler / Night caller.** Not applicable to reads. The underlying state they disclose is written by `labor-system.ts#runNightDomainPasses` (520–559) and `finance-system.ts#createFinanceSystem` (130–196) at Night. Source-verified.

**Persisted state and invariants.** `extendedSystems.labourCompliance.{filings,ppe,obligations}`, `state.labour.{wagesPayableCents,payrollDueDay,payrollOverdueDays}`, `programsState.applications` markers; validated by `engine/state/invariants-extra.ts` (408–437) and the hub `assertStateInvariants`. Source-verified.

**Observation / alert.** `observe-alerts.ts#deadlineObservation` emits `labour_filing` deadlines keyed `labour_filing:<id>:<year>` with `enablingTool:'file_labour_compliance'` and a `payroll` deadline keyed `payroll:<year>` with `enablingTool:'pay_payroll'`; `get_labour_compliance_status` also publishes Night-charged `unfiledMarkers` that would otherwise be visible only in alerts. Source-verified.

**Ledger / NAV settlement.** No posting by these reads; they surface already-posted `fines`/`cash`, `labor`/`cash` and `insurance`/`cash` effects. Source-verified.

**Exact source symbols (index).** `tools/registry/compliance.ts#complianceToolEntries`; `tools/registry/observe.ts#observeToolEntries`; `tools/registry/finance.ts#financeToolEntries`; `tools/registry.ts#TOOL_REGISTRY#providerVisibleTools#exportToolSchemas#availableToolsForState`; `engine/observe-alerts.ts#deadlineObservation#labourComplianceObservation`; `engine/finance/obligations-night.ts#upcomingObligationItems`; `engine/labour-compliance.ts#LABOUR_FILING_REQUIREMENTS#ppeStatus`; `engine/state/invariants-extra.ts`.

**Evidence class:** all claims in this stage are **source-verified**; no **runtime-probed** claim is made.

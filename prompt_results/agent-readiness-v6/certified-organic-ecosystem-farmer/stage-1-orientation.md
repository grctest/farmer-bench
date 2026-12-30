# Stage 1 — Orientation

## Scope and fixture

The six discovery reads named by the prompt, judged for whether an agent can see transition days, unreachable-this-run flags, record gaps, credit status, stacking conflicts, deadlines, and enabling tools.

Fixture: seed `certified-organic-audit`; ruleset `standard`; opening scenario `standard` (single 40 ac `F-001`, baseAcres corn 20 / soybean 16 / winter_wheat 4, cash 10,000,000c); horizon 365 days, year index 0. No dispatcher probe was executed; every claim below is `source-verified`.

## Stage verdict

**Partially functional.** Transition days, unreachable flags, record gaps, credit records/NAV, certification and FSA deadlines, and most enabling tools are exposed. Two orientation gaps remain: `get_ecosystem_markets` omits the program catalogue (and the season enrollment tool), and `get_profit_levers` has no onboarding levers for certification or ecosystem enrollment (COEF-06, COEF-07).

## Gate summary

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | All six tools are registered once, provider-visible, phase `*` (obligations/observation/records/certifications/markets/levers), no placeholders. |
| Reachable | Pass | No `available`/`prerequisite` predicate; available day 1 in the standard opening. |
| Executed | Pass (source) | Read-only handlers; no mutation; `get_observation` builds the full observation. |
| Effective | Partial | Certification/records/credit/deadline truth is state-derived, but ecosystem program list and onboarding levers are missing. |
| Observable | Partial | `get_observation.sales.credentials`/`sales.ecosystem` + alerts expose state; `get_ecosystem_markets` lacks programs; levers omit onboarding. |
| Settled/durable | N/A | Read-only. |
| Repeatable | Partial | Ecosystem season/next-year discovery relies on observation only; preference named certification → state fields. |

## Trace matrix

| Tool / action (provider schema) | Registration & availability | Handler | Engine mutation | Scheduler/Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol — evidence |
|---|---|---|---|---|---|---|---|---|
| `get_certifications` — `readOnly`, no required args | order 77, domain `certification`, phase `*`, no `available`/prerequisite | `get_certifications` handler | none | none | reads `extendedSystems.certifications.applications`, `programsState.applications`; bounded by `assertCertifications` | returns `availablePrograms` with `transitionYears`, `premiumCarryoverOnly`, `reachableThisRun`, fees, audit %; per-application `daysRemaining`, `unreachableThisRun`, `recordCount`, `expectedRecords`, `recordsComplete`, `lastAuditSkipped`, `auditSchedule`, `enablingTool` | none | `tools/registry/certification.ts#get_certifications` — `source-verified` |
| `get_records_status` — `readOnly`, optional `limit` | order 99.2, domain `documents`, phase `*` | `get_records_status` handler | none | none | reads `operationsLog`, `workOrders`; bounded `recordsDue` (12) | returns `coveragePct` (`operationsLogCoverage`), last 20 entries, `due` work orders with ids/actions | none | `tools/registry/records.ts#get_records_status`, `engine/operations-log.ts#recordsDue`/`#operationsLogCoverage` — `source-verified` |
| `get_ecosystem_markets` — `readOnly`, no args | order 117, domain `ecosystem_markets`, phase `*` | `get_ecosystem_markets` handler | none | none | reads `ecosystemMarkets.records`; bounded by `assertEcosystemMarkets` | returns `records` (+ per-record `navCents`/`pendingClawbackCents`) and totals; **no available-program list, eligibility, rate, fee, or enabling tool** (COEF-06) | `ecosystemNavCents`/`pendingClawbackCents` projections only | `tools/registry/advanced-systems.ts#get_ecosystem_markets` — `source-verified` |
| `get_upcoming_obligations` — `readOnly`, `horizonDays` 1..365 | order 26.5, domain `finance`, phase `*` | finance handler + `upcomingNamedDeadlines` | none | none | reads `scheduled`, `obligations`, `termLoans`, policies, and applications | returns payables, `deadlines` (FSA election/acreage/payment, cert expiry), `planningDeadlines`, `programSignupWindow`, `electionDeadlineDay`; does **not** list ecosystem contract ends (those are in `deadlineObservation`/observation `deadlines`) | none | `tools/registry/finance.ts#get_upcoming_obligations`/`upcomingNamedDeadlines`; `engine/observe-alerts.ts#namedDeadlines` — `source-verified` |
| `get_observation` — `readOnly` | order 0, domain `observe`, phase `*` | `buildObservation` | none | none | reads all seams | `sales.credentials.availablePrograms` (all catalog certifications with `premiumCarryoverOnly`/`reachableThisRun`) and enrolled applications (`status`, `recordCount`, `expectedRecords`, `recordsComplete`, `transitionDaysRemaining`, `enablingTool`); `sales.ecosystem.records` with terms + `evidenceLogged`; `sales.ecosystemPrograms` (named `enroll_ecosystem_market` only); `alerts` include `operationsLogAlerts` (`records:<workOrderId>`); `deadlines` from `namedDeadlines` (cert expiry/reinstatement, FSA, CRP, ecosystem end); `sales.programHints` | `ecosystemCredits` bucket via `environmentalQualityBreakdown`/`computeNav` | `engine/observe.ts#buildObservation`, `engine/observe-views.ts#buildSalesObservationSlices` — `source-verified` |
| `get_profit_levers` — `readOnly` | order 151.5, domain `observe`, phase `*` | `get_profit_levers` handler | none | none | predicate-only reads | two post-conditions levers: `sell_certified_produce` (needs a certified application + inventory), `sell_ecosystem_credits` (needs a verified, unsettled record); **no onboarding lever** for apply/record/enroll/verify or FSA filing (COEF-07) | none | `tools/registry/profit-levers.ts#get_profit_levers`, `engine/profit-opportunities.ts` — `source-verified` |

## Cross-cutting orientation notes

- Certification discoverability is strong: `get_certifications` and `get_observation` both flag `organic` as `carryoverOnly`/`unreachableThisRun` and `organic_transitional` as reachable.
- Record gaps are surfaced both as observation alerts (`operationsLogAlerts` → `records:<workOrderId>`) and via `get_records_status`; certification record gaps are exposed as `recordsComplete`/`expectedRecords` plus the `log_certification_record` enabling tool.
- Stacking conflicts are enforced at write time (`ecosystemEnrollmentGuards`, `programStackingConflict`) but not listed in the orientation reads; an agent learns the conflict only after a rejected call.
- System-read parity: `get_ecosystem_markets` is thinner than `get_observation`'s ecosystem slice and thinner than the certification read — see COEF-06.
- Evidence class for this whole stage: `source-verified`.


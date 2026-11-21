# Stage 1 — Orientation

Intended behavior: before acting, an agent can read its certification standing, record-keeping status, ecosystem markets, and upcoming obligations, and can see compliance deadlines in observations. The design is documented in `lat.md/compliance-trade.md#Certifications`, `#Records and logbooks`, `lat.md/marketing-channels.md#Ecosystem markets`, `lat.md/finance.md#Obligations, tax, and bankruptcy`, and `lat.md/tools.md#Observations`.

## What works now

All four orientation reads are exposed, reachable, callable, and return real state-derived data (seed-1 probe):

- `get_certifications` (`src/farmbench/tools/registry/certification.ts:210`) lists all six catalog programs including `organic_transitional` and reports, per application, `status`, `daysRemaining`, `premiumPct`, `unreachableThisRun`, `recordCount`, `expectedRecords`, and `recordsComplete`. It is `readOnly: true` (`certification.ts:214`) — v2 CE-11 fixed.
- `get_records_status` (`src/farmbench/tools/registry/records.ts:51`, `readOnly: true` at `:55`) reports `coveragePct`, recent `entries`, and `due` work from `recordsDue` (`src/farmbench/engine/operations-log.ts:145`).
- `get_ecosystem_markets` (`src/farmbench/tools/registry/advanced-systems.ts:175`, `readOnly: true` at `:179`) reports each record plus `navCents` via `ecosystemNavCents` (`src/farmbench/engine/ecosystem-markets.ts:313`).
- `get_upcoming_obligations` (`src/farmbench/tools/registry/finance.ts`, backed by `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`) returns the payable wall **and now a `deadlines` array**. Seed-1 probe returned `deadlines: [{ id: 'fsa_election', dueDay: 30, enablingTool: 'apply_grant' }]` — a genuine improvement over v2, where this tool was payables-only.
- `buildObservation` publishes named deadlines on a 60-day horizon (`NAMED_DEADLINE_HORIZON_DAYS = 60`, `src/farmbench/engine/observe.ts:49`; `namedDeadlines` at `:1608`), including certification expiry/reinstatement (`:1682`), compliance filings (`:1749`), insurance, contracts and leases, plus operations-log gaps via `operationsLogAlerts` (`observe.ts:914`, `operations-log.ts:165`).

The tool registry is clean at runtime: 401 registrations / 401 unique names. The five ecosystem tools each appear exactly once; the duplicate/shadowing concern from v1 was a non-finding and remains so.

## What is broken or missing now

CE-9 (PARTIAL) — the deadline picture is incomplete for this persona:

- `namedDeadlines` (`src/farmbench/engine/observe.ts:1608-1771`) still has **no** `certifiedAt` transition-completion term, no FSA election/acreage/payment day, no CRP day-200 rental, and no ecosystem contract-end term. Only certification *expiry* and *reinstatement* appear (`:1682-1704`).
- The `fsa_election` deadline in `get_upcoming_obligations` is a single static advisory (day 30); it is not per-crop and does not surface the acreage-report (day 137) or payment (day 215) days that actually gate money.
- NEW-16 (Low): `get_ecosystem_markets` publishes `navCents` but no pending clawback/permanence liability, so an agent cannot see, from orientation alone, that cancelling a verified record will debit cash (see stage 5).

## Exact fixes

1. In `src/farmbench/engine/observe.ts#namedDeadlines` (`:1608`), extend the deadline projection with terms driven by the published constants: import `FSA_ENROLMENT_DEADLINE_DAY`, `FSA_ACREAGE_REPORT_DEADLINE_DAY`, `FSA_PAYMENT_DAY` from `src/farmbench/engine/programs.ts#...` and `src/farmbench/catalog/data/...`; import the CRP rental day from `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight`; use `record.endsYearIndex/endsDay` (`src/farmbench/engine/ecosystem-markets.ts:235`) for ecosystem contract end; and use `application.certifiedAt` (`src/farmbench/engine/certifications.ts:345`) for transition completion. Give each an `enablingTool` (for example `apply_grant`, `file_acreage_report`, `cancel_ecosystem_enrollment`).
2. In `src/farmbench/tools/registry/advanced-systems.ts` (`get_ecosystem_markets`, `:175`), add `pendingClawbackCents` per record, derived from `ecosystemPermanenceClawback` (`:325`) with `yearsHeld = state.clock.yearIndex - record.startedYearIndex`, so the agent can price permanence exposure during orientation.
3. In `get_upcoming_obligations`, expand the `deadlines` list with the acreage-report and payment days for each elected `arc_plc:*` crop, keyed from `state.programsState.applications`.

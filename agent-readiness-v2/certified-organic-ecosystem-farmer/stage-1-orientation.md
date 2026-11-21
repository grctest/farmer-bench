# Stage 1 — Orientation

The agent's first moves are read-only: certification standing, record coverage, ecosystem markets, upcoming obligations, and observation notices/deadlines. This stage checks whether all four named reads are genuinely exposed, phase-safe, and actionable before any premium-seeking action.

## Intended behavior (design docs)

`lat.md/compliance-trade.md#Certifications` describes standing reads (transition days, premium, records, audit history); `lat.md/compliance-trade.md#Records and logbooks` says `get_records_status` exposes coverage and due records; `lat.md/marketing-channels.md#Ecosystem markets` advertises credit/NAV reporting; `lat.md/tool-catalog.md#Money and risk` covers `get_upcoming_obligations` via the finance group; `lat.md/tool-domains.md` and `lat.md/simulation.md#Phase clock` describe observation and phase rules.

## What works now (verified, seed 1)

- All four reads are registered and callable through `invokeTool` in interactive phases. `get_certifications` (`src/farmbench/tools/registry/certification.ts:204-277`) returns program definitions, application status, `daysRemaining`, `premiumPct`, `recordCount`, `expectedRecords`, `recordsComplete`, and audit markers.
- `get_records_status` (`src/farmbench/tools/registry/records.ts:48-72`) carries `readOnly: true` (line 55) and returns `coveragePct`, the last 20 entries, and up to 50 due records.
- `get_ecosystem_markets` (`src/farmbench/tools/registry/advanced-systems.ts:202`) returns every enrollment record with computed `navCents` from `ecosystemNavCents` (`src/farmbench/engine/ecosystem-markets.ts:204-214`).
- `get_upcoming_obligations` returns a horizon-sorted payable wall — on seed-1 day 1 it reports the 450,000c lease-rent installment due that day (probe).
- The registration surface is clean: 371 registrations / 371 unique names, and the four ecosystem tools each appear exactly once. The v1 "duplicate registration" suspicion remains a confirmed non-finding.
- Phase gating is enforced; `end_phase` in the reflection phase returns `PHASE_NOT_ALLOWED` (probe), and reads use `phase: '*'`.

## What is broken or missing now (current source)

1. **The first honest read reveals the dead end (CE-1).** Day-1 `get_certifications` reports `organic` with `transitionYears: 3`, `daysRemaining: 1095`, `premiumPct: 18` (catalog `src/farmbench/catalog/data/certifications/certifications.json`, `organic` entry; arithmetic in `src/farmbench/engine/certifications.ts#certificationStatus:63-68`). No amount of polling makes it reachable in 365 days.
2. **Sparse deadline view (CE-9, PARTIAL).** `buildObservation` now has `namedDeadlines` on a 60-day horizon (`src/farmbench/engine/observe.ts:34-35, 1270-1404`) projecting certification *expiry*/reinstatement, compliance filings, insurance, contracts, and leases. It still does **not** project: transition completion (`certifiedAt`), FSA election/acreage/payment days, CRP day 200, disaster deadlines, or ecosystem contract end. On seed-1 day 1 the probe's `deadlines` array is empty (`OBS_DEADLINE_KINDS=[]`). Payables remain inside 3 days (`NEAR_TERM_DEADLINE_DAYS = 3`, line 32).
3. **`get_certifications` and `get_ecosystem_markets` are not marked `readOnly` (CE-11).** Neither registry entry carries the flag (grep for `readOnly` in `certification.ts` and `advanced-systems.ts` returns nothing), unlike `get_records_status`. They consume an ordinary round like mutations.

## Exact fixes

- Add `complianceDeadlines()` to `buildObservation` projecting `certifiedAt`, `FSA_ENROLMENT_DEADLINE_DAY`, `FSA_ACREAGE_REPORT_DEADLINE_DAY`, `FSA_PAYMENT_DAY`, CRP day 200, disaster deadlines, ecosystem `endsYearIndex/Day`, and `operationsLogAlerts` gaps, each with an `enablingTool`.
- Add `readOnly: true` to the `get_certifications` and `get_ecosystem_markets` tool definitions.
- Add `data.unreachableThisRun: true` to `get_certifications` when `daysRemaining > 365 - state.clock.day`, so the agent can abandon `organic` without computing the horizon itself.

**Citations:** `lat.md/compliance-trade.md#Certifications`, `lat.md/compliance-trade.md#Records and logbooks`, `lat.md/marketing-channels.md#Ecosystem markets`, `lat.md/tool-catalog.md#Money and risk`, `lat.md/simulation.md#Phase clock`, `src/farmbench/tools/registry/certification.ts#certificationToolEntries`, `src/farmbench/tools/registry/records.ts#recordsToolEntries`, `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe.ts#namedDeadlines`.

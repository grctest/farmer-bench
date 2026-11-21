# Stage 1 — Orientation

**Intended behavior.** The agent should be able to see its records standing before acting: `get_records_status` reports coverage and entries due, and `buildObservation` surfaces record gaps and filing deadlines alongside other alerts, so an evidence-first farmer can close gaps before an inspection samples them. Design intent is in `lat.md/compliance-trade.md#Records and logbooks`, `lat.md/tools.md#Observations`, and `lat.md/information-programs.md#Programs`.

## What works now

- `get_records_status` (`src/farmbench/tools/registry/records.ts:51`) is registered, phase `*`, `readOnly: true`, and returns `coveragePct`, the last 20 `entries`, and `due` records. Seed-1 probe on day 1: `{coveragePct: 100, entries: [], due: []}`; after a completed `plant` work order: `{coveragePct: 0, due: [{workOrderId:'WO-001', action:'plant', targetId:'F-001'}]}`.
- The numbers come from live state helpers: `operationsLogCoverage` (`src/farmbench/engine/operations-log.ts:150`) and `recordsDue` (`:145`), not from a cached flag.
- Gap alerts are published in the agent briefing: `operationsLogAlerts(state)` is spread into `buildObservation` at `src/farmbench/engine/observe.ts:914` (builder at `:643`), so an agent that reads observations sees `No log entry for completed plant on F-001`.
- `get_chain_audit` (`src/farmbench/tools/registry/foundation.ts:96`) returns a live `chainAuditReport` (`src/farmbench/engine/chain-audit.ts:33`) with per-duty statuses; a seed-1 probe returned all `crop-season` duties as `missing` with year/day coordinates.
- `get_nmp_status`, `get_mmp_status`, and `get_labour_compliance_status` expose the related filing seams read-only.

## What is broken or missing now

- **RL-6 (Medium): static compliance filing deadlines are invisible.** `namedDeadlines` only pushes a `compliance_filing` deadline when `complianceAppliedDay(...)` is non-null and the filing is unfiled (`src/farmbench/engine/observe.ts:1749-1768`). That excludes every fixed-due requirement in `COMPLIANCE_FILING_REQUIREMENTS` (`src/farmbench/engine/compliance-system.ts:53`), including `acreage_report` (day 137), `insurance_sales_closing` (15), `property_tax_installment_1` (31), `property_tax_installment_2` (214), `lease_notice` (185), and `application_records`. A seed-1 day-1 `get_observation` returned only `lease_rent` (day 1) and `insurance_claim_cutoff` (day 344) — no filing deadline of any kind. The agent must know the due days out-of-band or discover them by filing late.
- `get_records_status` does not report filing deadlines at all; its `data` object contains only `coveragePct`, `entries`, and `due` (`src/farmbench/tools/registry/records.ts:64-68`). Stage 1's "filing deadlines" expectation is only partially met by the general observation path, and that path is incomplete as above.
- The `entries` view is hard-sliced to the last 20 (`src/farmbench/tools/registry/records.ts:66`) even though retention is 120 (`src/farmbench/engine/operations-log.ts:13`), so a long-season agent cannot review older evidence through the status tool.
- `get_chain_audit` reports missing duties but attaches no `enablingTool` for them (`src/farmbench/engine/chain-audit.ts:41-50`), so the briefing cannot tell the agent how to close a chain gap.

## Exact fixes

1. In `src/farmbench/engine/observe.ts#namedDeadlines` (around `:1749`), push a deadline for **every** requirement with a `dueDay`, not only application-relative ones: compute `scheduledComplianceDueDay(requirement, { filedDay: null, applicationDay })` and call `push('filing:' + requirement.id, 'compliance_filing', yearIndex, dueDay, null, 'file_report')`. Keep the existing dynamic branch for `dueDaysAfterApplication`.
2. Add `filingDeadlines` (derived from `COMPLIANCE_FILING_REQUIREMENTS` and `complianceFiledDay`) to `get_records_status` data in `src/farmbench/tools/registry/records.ts:64-68`, or point the agent at the new observation deadlines in the tool description.
3. Replace the hard-coded `.slice(-20)` at `src/farmbench/tools/registry/records.ts:66` with a bounded `limit` argument (reusing the handler's existing `limit` pattern for `due`) so an agent can page through retained evidence.
4. Include a `enablingTool`/`toolNames` hint on missing chain-audit rows in `src/farmbench/engine/chain-audit.ts#chainAuditReport` by reading the duty's `toolNames` from `src/farmbench/engine/lifecycle-chains.ts#allDuties` (`:368`).

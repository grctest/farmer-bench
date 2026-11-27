# Stage 1 — Orientation (labour-compliance farmer)

## Stage verdict

**Functional.** `get_labour_compliance_status`, `get_safety_status`, `get_upcoming_obligations` and `get_observation` are live; filing requirements, due days, PPE stock, hazard factor and payroll deadlines are discoverable.

## Scope

Filing requirements, due days, filed records, PPE stock, hazard factor, wages payable, payroll deadline and injury notices visible before a deadline.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `get_labour_compliance_status` in `src/farmbench/tools/registry/compliance.ts#complianceToolEntries:862` (phase `*`); `get_safety_status` in `src/farmbench/tools/registry/observe.ts#observeToolEntries:1152`; `get_upcoming_obligations` in `src/farmbench/tools/registry/finance.ts#financeToolEntries:663` | source-verified |
| Provider schema / aliases | Read-only closed schemas from `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | Status returns `{requirements, filings, ppe, ppeHazardFactor}`; safety returns incidents/certifications/notices | source-verified |
| Engine mutation | None (read-only) | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:542-564` advances compliance nightly for owner-only and hired-crew farms | source-verified |
| Persisted state / invariants | `LabourComplianceState` on `extendedSystems.labourCompliance`; `assertStateInvariants` | source-verified |
| Observation | `src/farmbench/engine/observe-alerts.ts:508-523` publishes `labour_filing` deadlines with `enablingTool:'file_labour_compliance'` and a `payroll` deadline with `pay_payroll` | source-verified |
| Ledger / NAV / scoring | No posting; `src/farmbench/engine/scoring.ts#scoreFarmRun` reads state | source-verified |

## Positive path

Before day 60/120 the agent can read both filing requirements from status and from `namedDeadlines` in observation, see wages payable in the obligations wall, and read the current PPE hazard factor.

## Negative / guard path

`get_safety_status` does not include PPE stock or hazard factor, so the injury-relevant view must be assembled from two tools (LC-83-4).

## Citations

`src/farmbench/tools/registry/compliance.ts#complianceToolEntries`, `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/tools/registry/finance.ts#financeToolEntries`, `src/farmbench/engine/labour-compliance.ts#LABOUR_FILING_REQUIREMENTS`, `src/farmbench/engine/labour-compliance.ts#ppeHazardFactor`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- LC-83-4 — Low — add `ppe`/`ppeHazardFactor` to `get_safety_status` data so injury-relevant state is in one view.

# Stage 6 — Scope limits (labour-compliance farmer)

## Stage verdict

**Functional.** The full-working-age assumption removes child-labour duties without hiding minimum-wage or guest-worker obligations, and neither the filing schema nor status exposes an age-gated exemption.

## Scope

Verify the full-working-age assumption disables child-labour duties without hiding minimum-wage or guest-worker obligations, and that no caller can invent age-gated exemptions.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | Only two public filing ids in `complianceToolEntries`; no child-labour tool | source-verified |
| Provider schema / aliases | `filingId`/`filing_id` validated by `src/farmbench/engine/labour-compliance.ts#isLabourFilingId` against `LABOUR_FILING_IDS` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` rejects unknown ids | source-verified |
| Handler | `src/farmbench/tools/registry/compliance.ts#complianceToolEntries` (`file_labour_compliance` tool) passes only validated ids to `fileLabourFiling` | source-verified |
| Engine mutation | `LABOUR_FILING_REQUIREMENTS` contains only `minimum_wage_report` (day 60) and `guest_worker_plan` (day 120) | source-verified |
| Scheduler / Night caller | `advanceLabourComplianceNight` iterates only these two requirements | source-verified |
| Persisted state / invariants | `LabourComplianceState.filings` records only published ids; `assertStateInvariants` | source-verified |
| Observation | `observe-alerts.ts:508` publishes exactly the two requirements as `labour_filing` deadlines | source-verified |
| Ledger / NAV / scoring | No age-based exemption posting exists; `scoreFarmRun` reads cash/fines | source-verified |

## Positive path

An agent files the two published forms; no child-labour duty appears in status, observation or the filing handler.

## Negative / guard path

A caller supplying `child_labour` or any invented id receives `VALIDATION_ERROR`; no age argument exists on any filing tool, so an exemption cannot be asserted.

## Citations

`src/farmbench/engine/labour-compliance.ts#LABOUR_FILING_IDS`, `src/farmbench/engine/labour-compliance.ts#isLabourFilingId`, `src/farmbench/engine/labour-compliance.ts#LABOUR_FILING_REQUIREMENTS`, `src/farmbench/tools/registry/compliance.ts#complianceToolEntries`, `src/farmbench/engine/observe-alerts.ts`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

No stage-specific defect was found in current source.

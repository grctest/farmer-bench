# Stage 3 — Follow-ups (labour-compliance farmer)

## Stage verdict

**Partially functional.** The bounded once-per-year follow-up is night-only, uses a fixed capped amount and persists `penalizedYears`; it stacks with the immediate filing fine without disclosure.

## Scope

`advanceLabourComplianceNight`; bounded once-per-year follow-up on late records, `penalizedYears` persistence, Night caller and absence of duplicate daily charges.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | No separate tool; Night-only engine pass | source-verified |
| Provider schema / aliases | n/a | source-verified |
| Dispatcher validation | n/a | source-verified |
| Handler | `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight:225-271` | source-verified |
| Engine mutation | For each late record not yet penalized this year, posts `labourFollowUpPenaltyCents` (2 × daily capped) and appends the year to `penalizedYears` | source-verified |
| Scheduler / Night caller | Single caller `src/farmbench/engine/labor-system.ts#runNightDomainPasses:563`, reached for owner-only and hired-crew farms | source-verified |
| Persisted state / invariants | `LabourFilingRecord.penalizedYears`; `assertStateInvariants` | source-verified |
| Observation | Filings status exposes `penaltyCents` from filing time, not the follow-up total | source-verified |
| Ledger / NAV / scoring | Balanced `fines`/`cash` posting; `scoreFarmRun` reads cash | source-verified |

## Positive path

On-time filings are skipped (`filedDay <= dueDay`). A late filing is charged once in the first Night after filing; subsequent nights and subsequent calls in the same year see `penalizedYears` and skip.

## Negative / guard path

No per-night duplicate charge occurs within a year. A late filing can cost the immediate capped penalty plus the follow-up in the same year; neither the tool description nor status discloses the total liability.

## Citations

`src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight`, `src/farmbench/engine/labour-compliance.ts#labourFollowUpPenaltyCents`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/tools/registry/compliance.ts#complianceToolEntries`, `src/farmbench/engine/ledger.ts#postLedgerEntry`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- LC-83-2 — Medium — disclose both charges in `get_labour_compliance_status`/tool description, or make the follow-up a top-up against one capped annual liability.

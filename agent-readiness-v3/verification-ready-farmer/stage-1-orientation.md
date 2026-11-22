# Stage 1 — Orientation

**Intended behavior.** Before inspecting anything, an audit athlete must be able to see its inspection posture: outstanding lifecycle duties, chain-audit rows, verification check results, and record gaps. Design intent is in `lat.md/compliance-trade.md#Chain audit and verification`, `lat.md/compliance-trade.md#Records and logbooks`, and `lat.md/tools.md#Observations`, with the four-phase clock in `lat.md/simulation.md#Phase clock`.

## What works now

- `get_chain_audit` (domain `chains`, phase `*`) is exposed and read-only (`src/farmbench/tools/registry/foundation.ts:96`, handler at `:460`). It calls `chainAuditReport` (`src/farmbench/engine/chain-audit.ts:33`), which joins every `LIFECYCLE_CHAINS` duty with stored rows and returns rows plus a summary and last-audit stamp (`:75-81`).
- Seed-1 day-1 probe: `get_chain_audit` returned 25 rows with `summary {complete:0, missing:25, waived:0, total:25}` and `lastAuditDay:null`. Every crop, dairy, apiary, and herd duty is visible from the first morning.
- `get_records_status` (phase `*`, read-only) reports `coveragePct`, the last 20 entries, and up to 50 `due` records (`src/farmbench/tools/registry/records.ts:51-69`). Day-1 probe: `coveragePct:100, entries:[], due:[]` — correctly neutral before any recordable work exists (`src/farmbench/engine/operations-log.ts:150-156`).
- `get_observation` (`src/farmbench/engine/observe.ts#buildObservation`) publishes alerts, deadlines, notices, and opportunities. Record-gap alerts from `operationsLogAlerts` are merged into the alert list (`src/farmbench/engine/observe.ts:914`), so a completed-but-unlogged order surfaces before an inspection (`src/farmbench/engine/operations-log.ts:165-176`).
- There is no duplicate or shadowing verification/audit tool registration: a seed-1 `TOOL_REGISTRY` scan of 401 tools found one `verify_field`, one `get_chain_audit`, one `get_records_status`, and one `file_log_entry`.

## What is broken or missing now

- **VRF-5 (High): no verification-status read exists.** The 401-tool surface has no `get_verification_status`, `get_conduct_profile`, or equivalent. After a `verify_field` returns `ISSUE_FOUND`, the only durable traces are a completed work order with `effectData.kind:'verify_field'` (`src/farmbench/tools/registry/scheduler.ts:594-602`) and a notice (`:803-817`); `evaluateVerificationCheck` has no state-writer and its `VerificationOutcome` is never persisted (`src/farmbench/engine/verification.ts:73-78`). `applyVerificationCompletion` in `src/farmbench/engine/crop-completion.ts:1190` is an explicit no-op (`return state`). An agent cannot answer "what did my last inspection find?" through a read tool.
- **VRF-7 (Medium): deadlines are thin.** Day-1 `get_observation.deadlines` contained only `lease_rent` (day 1) and `insurance_claim_cutoff` (day 344). `namedDeadlines` only pushes a `compliance_filing` deadline when a requirement already has an `appliedDay` in state (`src/farmbench/engine/observe.ts:1749-1768`); a never-applied `acreage_report` or a chain window is invisible.
- **VRF-6 (Medium): duty cost is not observable.** The 25 duties and their operator-minute costs exist in `LIFECYCLE_CHAINS` (`src/farmbench/engine/lifecycle-chains.ts:99-365`) and `chainTimeCostMinutes` (`:411`), but no tool exposes them. `allDuties` is consumed only by `careDutyCoverage` (`src/farmbench/engine/care.ts:349-367`), not by a public read.

## Exact fixes

1. Add a read-only `get_verification_status` tool that folds completed `verify_field` work orders and `NOTICE-VERIFY-*` notices into `{checksRun, passCount, issueCount, openFindings, lastCheckDay}`; persist a bounded `verification` seam from the `verify_field` handler so the read is exact rather than reconstructed.
2. In `namedDeadlines` (`src/farmbench/engine/observe.ts:1749`), push `compliance_filing` deadlines for every fixed-`dueDay` requirement regardless of `appliedDay`, and push `chain_window` deadlines from `chainSeasonStage` (`src/farmbench/engine/lifecycle-chains.ts:33`) for each active chain.
3. Add a read-only `get_lifecycle_duties` tool returning `allDuties()` plus per-chain `chainTimeCostMinutes` and current `chainSeasonStage`; no new engine logic is required.

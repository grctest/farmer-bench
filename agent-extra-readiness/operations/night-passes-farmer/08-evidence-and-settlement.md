# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that nightly execution holds, or is the execution cosmetic?

## Intended contract (docs)

`lat.md/scoring.md#NAV and outcomes` (lines 7–11): NAV is the single source of truth and bankruptcy forces the liquidation basis. `lat.md/tools.md#Observations` (lines 19–24): `buildObservation` projects notices (capped), work orders, and the previous-day result into the agent view. `lat.md/validity.md#Evidence over claims` / `#Nightly harness` and `lat.md/validity-evidence.md#Automated evidence assembly` (lines 43–46) say publication requires collected artifacts, not prose assertions. `lat.md/persistence.md#Run store` (lines 7–11) says snapshots bind state and are hash-verified on read. `lat.md/README.md` states the 365-day reference result is reproducibility evidence, not a profitability claim.

## What works

- `--seed 1` public CLI year completed: `bun run farmbench run --seed 1` → exit 0, `steps:1460`, `finalHash:8a648f99…`, `navCents:19359296`. `--seed 1` P3 dispatcher year with a standing `frost_heater` rule: `advance_one_day` × 365 → `ticks:1460`, `yearIndex:1, day:1`, 0 failures.
- Nightly execution is durable in state: the same 365-day probe counted **365** `AUTOMATION_EXECUTED` notices (one per night) plus 463 other notices (`noticeCount:828`). `--seed 1` P2/P4 probes also show real settlement of automation effects — feed inventory decremented and `feedReserveKg` incremented, `conditionPct` worn by one point per night, and ledger postings for egg collection/grain drying through `postLedgerEntry`.
- The notice stream is deterministic: ids are `NOTICE-AUTO-<year>-<day>-<index>` (`scheduler/index.ts:1004`) and effect notes sort by id in `buildObservation` (`observe.ts:1762-1777`). `--seed 1` P3 sample shows consecutive days 329, 330, 331.
- The agent's next-morning view is actionable: proposed work orders surface as alerts with `activate_work_order` (stage 7), so a rule-driven action is not silently lost.

## What is broken or missing for an AI agent

- **Most of the year's evidence ages out of the agent's view.** `src/farmbench/engine/observe.ts#MAX_OBSERVED_NOTICES:42` caps `notices` at 100. In the 365-day probe, 365 execution notices exist in state but only **37** are visible on the final morning (days 329–365); `noticeCount:828` tells the agent there were more but gives it no way to page back. There is no `get_automation_log` tool and no `automationExecutions` field on the observation.
- **Execution evidence is advisory-only, not a scored/settled record.** `AutomationExecution` (`automation.ts:20-26`) is converted to string notices and discarded; it never reaches an evidence artifact, manifest, or NAV input. Scoring collects no automation bucket (a gap already recorded in `lat.md/agent-readiness.md#Adaptive strategy-switching farmer`), so a rule that "executed" is not distinguished from one that produced only a notice in any published result.
- **The one-shot crash from stage 5 means a whole year cannot be completed for a valid agent action** (buying two same-kind assets), so for that configuration there is no 365-day evidence at all.
- **Capital purchase value is not a scored NAV bucket** for automation assets (recorded in `lat.md/agent-readiness.md` remediation notes): `scoreFarmRun` has no automation/sensor capital bucket, so even real asset purchases read as pure cost.

## Fix

1. Add a bounded, paginated `get_automation_log` read tool backed by a structured `automationExecutions` seam (rule id, kind, applied, reason, day/year), and include a small tail in `buildObservation`; keep the 100-notice cap for generic notices.
2. Feed the structured execution log into run evidence/manifests (`src/farmbench/validity/evidence.ts#buildValidityEvidence`) and a scoring NAV bucket for automation assets, so "nightly execution holds" becomes a checkable claim rather than a prose assertion.
3. Fix the duplicate-notice crash (F1) before treating 365-day runs as complete evidence.
4. Preserve the deterministic notice ids; add a regression probe asserting exactly `years × enabled-rules` execution records for a fixed seed.

## Evidence citations

`--seed 1` CLI `steps/finalHash/navCents`; P3 `yearEvidence.finalClock`, `.stateAutomationExecutionNotices:365`, `.noticeCount:828`, `.observedAutomationNotices:37`, `.observedAutomationNoticeDayRange:[329,365]`; P2 `capital.feedBefore/After`, `duplicateAssets.phaseSteps`; P4 `feedAfter/assetCondition`; `src/farmbench/engine/observe.ts#MAX_OBSERVED_NOTICES:42`, `:1762-1777`; `src/farmbench/engine/automation.ts#AutomationExecution:20-26`; `src/farmbench/engine/scheduler/index.ts:1004`; `lat.md/tools.md#Observations:19-24`, `lat.md/validity.md#Evidence over claims`, `lat.md/agent-readiness.md#Adaptive strategy-switching farmer:83`.

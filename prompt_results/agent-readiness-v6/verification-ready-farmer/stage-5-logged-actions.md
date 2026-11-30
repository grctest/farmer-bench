# Stage 5: logged actions (verification-ready, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `file_log_entry`, `get_records_status` | `tools/registry/records.ts#recordsToolEntries`; `engine/operations-log.ts#fileOperationsLog` | M/A/E | source-verified |
| Executed (auto) | `recordCompletedWorkOrder` | `engine/operations-log.ts:147`, called by `scheduler/index.ts:2090` | one deduplicated machine-filed row per order | source-verified |
| Executed (manual) | caller `action`/`actor`/`target` | `tools/registry/records.ts:20-50` forwards to `fileOperationsLog`; `loggedActionsFor` returns raw action strings (`operations-log.ts:160-163`) | no `workOrderId` binding | source-verified |
| Recoverable | `filedByAgent` semantics | manual rows `filedByAgent:true`; auto rows `false` | duplicate ids bounded | source-verified |

## Trace

`file_log_entry` and `get_records_status` agree on a bounded, deduplicated log; automatic work-order logging is live through `recordCompletedWorkOrder` in the scheduler. `filedByAgent` distinguishes manual from machine-filed rows, and `recordsDue`/`operationsLogCoverage` report gaps. The exploitable seam is V-01 (High): `loggedActionsFor` returns raw `action` text and `evaluateVerificationCheck` matches it directly (`verification.ts:232,271,286`), so `loggedActionsFor` admits machine-filed and agent-filed records alike with no work-order binding. V-03 remains: `executeCommand` can append a correct non-agent row (`commands.ts:83-99`) but has no live caller.

Finding links: [V-01](../findings-and-fixes.md#v-01--agent-filed-log-strings-can-satisfy-verification-record-checks), [V-03](../findings-and-fixes.md#v-03--command-execution-is-not-a-live-log-row-producer-partially-closed).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) V-01, V-03 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/reputation.ts#regulatorStandingView`.
Changed files: `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/observe-alerts.ts`. Historical stage analysis above is retained; no runtime probe was run.

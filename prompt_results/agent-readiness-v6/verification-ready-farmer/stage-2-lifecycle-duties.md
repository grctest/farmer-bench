# Stage 2: lifecycle duties (verification-ready, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | domain duty actions | `tools/registry/foundation.ts#foundationToolEntries`; `engine/lifecycle-chains.ts#LIFECYCLE_CHAINS` publishes `toolNames` | per-duty tool names validated | source-verified |
| Executed | `husbandry_task`, `assign_task` | labor/animal-care registries | operator minutes + cash | source-verified |
| Executed | `record_chain_audit` | `engine/chain-audit.ts#recordChainAudit` | bounded row per duty/id | source-verified |
| Observable | Night window notices | `lifecycleChainNotices` → `events.ts` → `buildObservation` | deduplicated notices | source-verified |

## Trace

Each duty names real domain tools (for example `process_value_added_batch` and `file_log_entry` at `lifecycle-chains.ts:377,384`); there is no generic "do duty" tool, as the prompt requires. `record_chain_audit` validates a `chainId`/`dutyId` pair against `allDuties` before mutating a bounded row (`chain-audit.ts#recordChainAudit`). Duty execution charges operator minutes/cash through the owning domain, and automatic duty records exist where the domain writes them. Night window notices are deduplicated by `uniqueNoticeId` and carried by the events system for the recorded opening scenario. No generic duty-execution tool is invented. Stage is partial only because V-01's filing seam can fake a record.

Finding link: [V-01](../findings-and-fixes.md#v-01--agent-filed-log-strings-can-satisfy-verification-record-checks).

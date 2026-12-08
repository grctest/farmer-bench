# Stage 3 — Chain audits

`record_chain_audit` persisting bounded evidence and `get_chain_audit` reporting the latest row per duty, missing/waived counts and dates; duplicate IDs, record-cap eviction and caller evidence claims.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `record_chain_audit` (`foundation.ts:200`), `get_chain_audit` (`:168`) |
| Reachable | Pass | always visible |
| Executed | Pass | `recordChainAudit` → `chainAuditReport` |
| Effective | Partial | evidence unscoped by year/field (V-A) |
| Observable | Partial | invalid chain/duty/tool is rejected with `VALIDATION_ERROR` (`foundation.ts:1110-1162`); the response readout can mismatch the persisted row (NEW-01) |
| Settled | Partial | cap = 2 × total duties (`chain-audit.ts:34-37`, `:186`) |
| Repeatable | Pass | same-day duplicate is replaced in place |

## Per-stage trace

- **Tool / schema:** `record_chain_audit`, `get_chain_audit`.
- **Registration / availability:** foundation registry.
- **Handler:** `recordChainAudit`, `chainAuditReport`.
- **Engine mutation:** append/replace `ChainAuditRecordState`.
- **Scheduler / Night caller:** none; notices elsewhere.
- **Persisted state / invariants:** `chainAudit.records` bounded; ids `AUD-<year>-<day>-<duty>` made unique via `uniqueId`.
- **Observation / alert:** `get_chain_audit` returns rows, records, summary, last audit date, `traceable`.
- **Ledger / NAV:** none.
- **Source symbols:** `[[src/farmbench/engine/chain-audit.ts#chainAuditReport]]`, `[[src/farmbench/engine/chain-audit.ts#chainAuditTraceable]]`.
- **Evidence class:** source-verified.

## Key observations

- `traceable` requires every chain duty to be `complete` (`chain-audit.ts:94-98`); waiver counts as not traceable because only `complete` is counted.
- Duplicate ids are prevented by `uniqueId` over existing records.
- Eviction: with more than 2× duty rows, the oldest rows drop and `chainAuditReport` then reports those duties as `missing`, which is conservative for traceability but loses the historical record.

**Stage verdict: Partially functional.**

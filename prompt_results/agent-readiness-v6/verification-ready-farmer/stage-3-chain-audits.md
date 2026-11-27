# Stage 3: chain audits

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Latest row per duty | get_chain_audit | Single read entry | `chainAuditReport` summarizes latest row, missing/waived counts and dates | n/a | bounded chain seam | n/a | n/a | chain-audit.ts:37 | source-verified |
| Duplicate/record-cap handling | record_chain_audit | `recordChainAudit` deduplicates by chain/duty/day | Bounded retention in chain seam | n/a | invariant bounds | n/a | n/a | chain-audit.ts:115 | source-verified |
| Production vs manual rows | n/a | Manual rows are agent-authored; domain actions do not auto-insert chain rows | No double-count path found in source | n/a | separate seams | n/a | n/a | chain-audit.ts, operations-log.ts | source-verified |

## Complete source trace

`chainAuditReport` is called from foundation.ts, community.ts, verification.ts and conduct.ts, so one summarizer feeds the read, the check and the conduct profile. `recordChainAudit` writes a bounded row keyed by duty; no source path lets a production action silently overwrite a manual row, and the invariant hub bounds the seam. The residual gap is an agent-trusted evidence claim: a `status=complete` row is an assertion, not an inspection of the work (the same trust boundary as V-01 for log entries).

## Stage findings

- V-04: read and write entries sit in the same registry group but different files.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)

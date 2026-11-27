# Stage 7 — Conservation restrictions and clawbacks

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `applyLeaseClawback` fines/cash + notice | `src/farmbench/engine/lease-engine.ts:1297-1359` | source-verified |
| Night breach trigger standing crop | `src/farmbench/engine/finance/transfers-night.ts:317-323` | source-verified |
| Restriction with `clawbackCents` on lease | `src/farmbench/engine/lease-engine.ts:62-63,168-198` | source-verified |
| Notice/renewal status tool | `src/farmbench/tools/registry/leases.ts:1413-1457` | source-verified |

## Complete trace

- Clawback is a balanced `fines`/`cash` posting capped by available cash; `LEASE_CLARITY_BREACH` notice deduplicated by `uniqueNoticeId`.
- `transfers-night.ts:322` calls `applyLeaseClawback` in the finance Night pass.
- Notices surface through `buildObservation`; `get_lease_status` publishes notice/renewal days.
- Obligations persist in lease state across ticks.

## §3 specific checks

- A conservation restriction is a real constraint with a ledger consequence, not just a notice.
- Zero-cash breach posts nothing (LD-03) and the proxy trigger is not agent-targetable (LD-04/LD-05 analogue).
- Notice/renewal dates persist in lease state and `programsState.applications`.

## Findings raised here

- LD-03 (Medium)

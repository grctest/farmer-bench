# Stage 12 — Unsellable and failed output

## Claim under audit

Verify fallback grade/contract and invariants prevent a cash mint.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `sell_*`, invariants |
| Registration + availability predicate | market registry; tick invariants |
| Handler | timing-curves.ts#contractSettlementMode:1027; state/invariants.ts#assertStateInvariants; harvest.ts:548-555 |
| Engine mutation | Downgraded lot settles lower; no phantom inventory |
| Scheduler / Night caller | Night settlement/invariants |
| Persisted state + invariants | Ledger/inventory stamps |
| Observation / alert | Specific rejection codes |
| Ledger / NAV settlement | No cash mint |
| Exact source symbols | timing-curves.ts:1016-1036; invariants.ts; grade-discounts.ts:61-64 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Cull stays cull | grade-discounts.ts:64 | source-verified | PASS |
| 2 | Pollination-failed lot not phantom inventory | crop-completion.ts mint guards | source-verified | PASS |
| 3 | Double-sale guarded | inventory + invariants | source-verified | PASS |
| 4 | Cooler prerequisite missing | crop-completion.ts:1326-1385 | source-verified | GAP — OS-01 |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PARTIAL | partial |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **OS-01 (Medium, open)** — No cooler asset kind or bunch-capacity gate; warm-held stems price only after decay

## Stage verdict

Stage 12 verdict: fail-closed except the missing cooling prerequisite.

# Stage 5 — Payroll gate (union advice)

Claim class: source-verified.

## Evidence matrix

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `consult_union_rep` direct tool (`registry/consultation.ts:312-364`, 5,000¢/1d labour) + `manage_consultation` union_rep topic; letter routing `union_notice→consult_union_rep` (lat `information-programs.md#Physical letters`) |
| Reachable | Pass | `pay_wages` handler calls `unionRepLabourBlock(state)` (`tools/registry/labor-payroll.ts:51-62`) after amount validation, before accrual |
| Executed | Pass | `unionRepLabourBlock` (`consultation.ts:1222-1247`): stale → `ADVICE_EXPIRED`; suggestion `seek_second_opinion` or confidence<0.6 → `BELOW_ACTION_THRESHOLD`; enablingTool `manage_consultation` |
| Effective | Partial | Latest resolved union labour reply governs (`unionRepLabourAdvice:1176-1213`, sorted by arrival). Absent advice → null block (`:1228-1229`): never-consulted farms set wages freely — same absent-neutral pattern as stage 4 (F111-03 companion). Only consumer found is this payroll path (grep) |
| Observable/recoverable | Partial | Block names rebooking via `manage_consultation` + consultId; stale boundary inconsistent: union `stale = now >= expiry` (`:1211`) flags expiry day itself stale, while `consultationIsFresh` (contract gate) treats expiry day as fresh via inclusive `infoNotExpired` (`:1136-1153`) — off-by-one between gates |
| Settled/durable | Pass | Advice from persisted records; block precedes any wage accrual mutation in handler |
| Repeatable/economical | Partial | Rebook cost 5,000¢ + 1d lag — cheap recovery; but rational agent avoids consult entirely unless a letter/other path forces engagement |

## Trace

`consult_union_rep {brief}` → paid record → Night reply (labour suggestion/confidence) → `pay_wages` → `unionRepLabourBlock` → allow/block → payroll accrual/Night settlement downstream (`labor-payroll.ts` settled-pay premium logic :73ff). No second wage-setting consumer of the block was found by grep.

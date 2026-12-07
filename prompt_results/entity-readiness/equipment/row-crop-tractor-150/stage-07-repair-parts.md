# Stage 07 — Repair and parts

## Stage question

Does `repair_machine` use the shared downtime/quote helpers, apply parts delays and express/yard modifiers, require parts and a skilled worker for yard repairs, and debit NAV once?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | `repair_machine` |
| Reachable | Pass | source-verified | Cash; yard needs parts + worker |
| Executed | Pass | source-verified | Handler computes and posts |
| Effective | Pass | source-verified | Condition gain, downtime, parts consumed |
| Observable & recoverable | Pass | source-verified | Quote/NAV fields; specific refusals |
| Settled & durable | Pass | source-verified | `readyTick` etc. |
| Repeatable & economical | Pass | source-verified | Deterministic multipliers |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Downtime | `src/farmbench/engine/machinery.ts#repairDowntimeDays` (`:994-1022`) | source-verified | 2/4 + parts − express − yard, floor 1 |
| Parts delay | `machinery.ts#repairPartsDelayDays` (`:980-986`) | source-verified | 0/5/2 |
| Quote | `machinery.ts#repairQuoteCents` (`:1025-1037`) | source-verified | ×1.5 express |
| NAV | `machinery.ts#repairNetNavCents` (`:1082-1090`) | source-verified | Gain − cost |
| Handler | `src/farmbench/tools/registry/machinery-repair.ts:244-321` | source-verified | Confirmed |
| Yard parts | `machinery-repair.ts:205-243` | source-verified | `PARTS_UNAVAILABLE` |
| Worker skill | `machinery-repair.ts:182-188` | source-verified | `INSUFFICIENT_SKILL` |
| Yard half quote | `machinery-repair.ts:279-282` | source-verified | Confirmed |
| One post | `machinery-repair.ts:346-372` | source-verified | Balanced |

## Full trace

- Tool: `repair_machine`.
- Handler: machine, worker, yard parts, downtime, quote, cash, condition.
- Engine: `repairMachine` + resale recompute; `readyTick`.
- Scheduler: readiness clears at tick; orders pause while out.
- Observation: `repairTimeDays`, `repairVendor`, `partsStatus`.
- Ledger / NAV: one balanced post.
- Invariants: persisted fields.

## Source-verified specifics and gaps

- A 150 hp row-crop tractor repair is materially more expensive than the utility tractor's because the quote scales with the machine's value.
- No runtime probe.

# Stage 07 — Repair and parts

## Stage question

Does `repair_machine` use the shared downtime/quote/NAV helpers, apply parts delays and express/yard modifiers, and require parts plus a skilled worker for yard repairs?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | `repair_machine` |
| Reachable | Pass | source-verified | Cash; yard parts/worker |
| Executed | Pass | source-verified | Handler posts |
| Effective | Pass | source-verified | Condition/downtime/parts |
| Observable & recoverable | Pass | source-verified | Quote/NAV fields |
| Settled & durable | Pass | source-verified | `readyTick` |
| Repeatable & economical | Pass | source-verified | Deterministic |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Downtime | `src/farmbench/engine/machinery.ts#repairDowntimeDays` (`:994-1022`) | source-verified | Confirmed |
| Parts delay | `machinery.ts#repairPartsDelayDays` (`:980-986`) | source-verified | Confirmed |
| Quote | `machinery.ts#repairQuoteCents` (`:1025-1037`) | source-verified | Confirmed |
| NAV | `machinery.ts#repairNetNavCents` (`:1082-1090`) | source-verified | Confirmed |
| Handler | `src/farmbench/tools/registry/machinery-repair.ts:244-321` | source-verified | Confirmed |
| Yard parts | `machinery-repair.ts:205-243` | source-verified | `PARTS_UNAVAILABLE` |
| Skill | `machinery-repair.ts:182-188` | source-verified | ≥0.5 |
| Yard half | `machinery-repair.ts:279-282` | source-verified | Confirmed |
| Post | `machinery-repair.ts:346-372` | source-verified | Balanced |

## Full trace

- Tool: `repair_machine`.
- Handler: worker/parts/downtime/quote/cash/condition.
- Engine: resale recompute; readyTick.
- Scheduler: readiness.
- Observation: repair fields.
- Ledger / NAV: one post.
- Invariants: persisted.

## Source-verified specifics and gaps

- Repair cost scales with the 16,000,000¢ machine value, so a full repair is substantially more expensive than on the utility tractor.
- No runtime probe.

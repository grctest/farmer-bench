# Stage 8 — Repair and parts

**Question:** Does `repairQuoteCents`/`repairDowntimeDays`/`repairToolEntries` expose all three paths with an exact schema, consume nothing on rejection, and restore condition/hours to the quote?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial (prompt drift) | source-verified |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Repair schema with vendor/express/conditionGain | `repairToolEntries` `src/farmbench/tools/registry/machinery-repair.ts:43` | source-verified | Pass |
| Parts 0/5/2, downtime 2 or 4 base | `repairPartsDelayDays` `machinery.ts:980`; `repairDowntimeDays` `:994` | source-verified | Pass |
| Express ×1.5 cash, −1 day; yard half cash, −1 day | `repairQuoteCents` `:1025`; `machinery-repair.ts:277` | source-verified | **Drift** |
| Yard skill ≥0.5, 4 crew-hours | `machinery-repair.ts:136`, `:30` | source-verified | Pass |
| Rejected quote consumes nothing | early returns `machinery-repair.ts:83-110` | source-verified | Pass |
| Restored condition matches quote | `repairMachine` + `conditionGainApplied` | source-verified | Pass |

## Trace

`repair_machine` → handler → gain clamp → quote/downtime → `repairMachine` → `outOfService`/`readyTick` → ledger post → invariants.

## Specifics and gaps

- Prompt says downtime is "2 or 4 days plus parts delay, express at 1.5×"; current formula also subtracts a day for express and a day for yard.

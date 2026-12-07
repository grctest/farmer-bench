# Stage 8 — Repair and parts

**Question:** Does the repair surface expose full/express/yard paths with an exact schema, consume nothing on rejection, and restore condition/hours to the quote?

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
| Repair schema vendor/express/conditionGain | `repairToolEntries` `machinery-repair.ts:43` | source-verified | Pass |
| Parts 0/5/2; downtime base 2 or 4 | `repairPartsDelayDays` `machinery.ts:980`; `repairDowntimeDays` `:994` | source-verified | Pass |
| Express ×1.5, −1 day; yard half cash, −1 day | `repairQuoteCents` `:1025`; `machinery-repair.ts:277` | source-verified | **Drift** |
| Yard skill ≥0.5, 4 crew-hours | `machinery-repair.ts:136`, `:30` | source-verified | Pass |
| Rejection consumes nothing | early returns | source-verified | Pass |
| Restored condition matches quote | `repairMachine` | source-verified | Pass |

## Trace

`repair_machine` → quote/downtime → `repairMachine` → out-of-service/readyTick → ledger → invariants.

## Specifics and gaps

- Prompt describes "2/4 days plus parts delay"; the current formula also subtracts a day for express and yard.

# Stage 7 — Repair and parts

**Question:** Do `repairQuoteCents`, `repairDowntimeDays` and `repairToolEntries` price parts/downtime, expose full/express/yard paths, debit nothing on rejection, block a baler under repair, and post condition+cash once?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial — prompt drift on downtime maths | source-verified |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Repair tool with vendor/express/conditionGain schema | `src/farmbench/tools/registry/machinery-repair.ts:43` `repairToolEntries` | source-verified | Pass |
| Quote = resale basis × gain% (express ×1.5) | `repairQuoteCents` `src/farmbench/engine/machinery.ts:1025`; `REPAIR_EXPRESS_MULTIPLIER` `:977` | source-verified | Pass |
| Parts delay 0 stocked / 5 peak / 2 otherwise | `repairPartsDelayDays` `:980`; `isPeakRepairSeason` `:989` | source-verified | Pass |
| Downtime base 2 or 4 days | `repairDowntimeDays` `:994` | source-verified | Pass |
| Express and yard each shave a day (current) | `repairDowntimeDays` `:994` | source-verified | **Drift: prompt says "plus parts delay" without the −1** |
| Yard repair half cash, skill ≥0.5, 4 crew-hours | `machinery-repair.ts:277` cost/2, `:136` skill gate, `REPAIR_YARD_LABOUR_HOURS` `:30` | source-verified | Pass |
| Rejected quote consumes nothing | `INSUFFICIENT_CASH`/`UNKNOWN_MACHINE`/`MACHINE_AT_FULL_CONDITION` return before posting | source-verified | Pass |
| Under-repair machine blocked | `REPAIR_ALREADY_PENDING` `machinery-repair.ts:88`; `outOfService` gates activation | source-verified | Pass |
| Cash posted once | `applyEffects` post `machinery-repair.ts:355` | source-verified | Pass |

## Trace

`repair_machine {machineId, conditionGain, vendor, express, workerId}` → handler `machinery-repair.ts:43` → condition gain clamped → quote helpers → downtime helpers → `repairMachine` sets condition/resale → `outOfService` + `readyTick` → `applyEffects` posts repairs/cash (and inventory for parts) → `assertStateInvariants`.

## Specifics and gaps

- Yard repair uses a stocked spare-parts lot (`machinery-repair.ts:215`) and a skill ≥0.5 worker; owner labour is exempt from the skill floor.
- **Prompt drift:** the current downtime formula is `base + partsDelay − express(1) − yard(1)` (min 1), not "2/4 days plus parts delay".

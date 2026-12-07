# Stage 5 — Fatigue, PPE and safety

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `rest_worker`, `buy_ppe`, `complete_safety_inspection`, `evaluateWorkSafety`; trace `safetyHazardRate`, `ppeStatus`, `ppeHazardFactor`, and worker injury availability; fatigue/rest, PPE stock and safety incidents change capacity or cost during repeat cutting.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | labour/compliance tool entries (`src/farmbench/tools/registry/labor.ts#laborToolEntries`) | source-verified |
| Reachable | Yes | requires employed workers | source-visible |
| Executed | Yes | `evaluateWorkSafety` (`src/farmbench/engine/safety.ts:71`), `ppeStatus` (`src/farmbench/engine/labour-compliance.ts:216`), `advanceLabourComplianceNight` (line 360) | source-verified |
| Effective | Yes | `safetyHazardRate` (`safety.ts:20`) and `ppeHazardFactor` (`labour-compliance.ts:178`) price hazard; `rollInjury` in `src/farmbench/engine/labor-system.ts` applies injuries |
| Observable/recoverable | Yes | PPE status and inspection alerts |
| Settled/durable | Yes | injury/fatigue state persisted; scheduler refuses exhausted/injured hands (`lat.md/scheduler.md`) |
| Repeatable/economical | Yes | rest recovers capacity for the next cut | source-verified |

## Stage trace

- Tool/schema: rest, PPE purchase, safety inspection, evaluate.
- Handler: safety/compliance engine functions.
- Engine mutation: PPE stock, injury record, fatigue.
- Scheduler/Night: `advanceLabourComplianceNight`; scheduler fatigue floor (`fatigueCapacityMultiplier`, `lat.md/scheduler.md`).
- Persisted state/invariants: worker illness/injury bounds (`lat.md/invariants.md`).
- Observation/alert: PPE and safety alerts.
- Ledger/NAV: PPE cost posted; injury reduces capacity.

## Notes

The persona's safety loop is generic labour code but is fully wired: hazard and PPE factors feed a live gate, and an exhausted or injured hand is refused by dispatch rather than silently used.

**Result: functional.**

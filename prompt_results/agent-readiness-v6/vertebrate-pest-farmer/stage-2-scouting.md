# Stage 2 - Scouting

Scout a field, pay the standard fee, get a bounded noisy sighting and create the optional wildlife seam.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `scout_wildlife` at order 91.1. |
| Reachable | Pass | `M/A/E`, a real field and enough cash. |
| Executed | Pass | Handler records an observation and posts the scouting fee. |
| Effective | Partial | Sighting is noisy and bounded, but the act of scouting also switches on hidden-pressure damage. |
| Observable/recoverable | Partial | Response discloses `damageModelActivated`; hidden pressure is never shown. |
| Settled/durable | Pass | Observation persists; cash posts. |
| Repeatable/economical | Partial | Can repeat, but each scout can activate damage without a control. |

## Trace

- **Tool/schema:** `scout_wildlife` (`M/A/E`, `field_work`), reads `fieldId`/`field_id` (`src/farmbench/tools/registry/wildlife.ts:30-37`).
- **Registration/availability:** order 91.1; no `available` predicate.
- **Handler:** validates field, reads seed from context, charges `scoutingCostCents(field.acres)`, draws `wildlifeObservation` with a hardcoded noise multiplier of 1, records it, posts `crop_protection`/cash, and returns `values`, `seamActive: true`, `damageModelActivated: !seamWasActive` (`src/farmbench/tools/registry/wildlife.ts:37-107`). A caller `noiseMultiplier` is ignored and echoed.
- **Engine mutation:** `recordWildlifeObservation` filters observations older than 30 days, enforces the 12-record cap, validates species keys, assigns a unique `WS` id and writes `field.wildlife` (`src/farmbench/engine/wildlife.ts:748-805`). It returns without creating a seam if the field had none and every value is zero (`777-782`).
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** `WildlifeFieldState.controls/observations`; caps are 4 controls and 12 observations (`src/farmbench/engine/wildlife.ts:138-142`).
- **Observation/alert:** scouting description explicitly says it activates the damage model (`src/farmbench/tools/registry/wildlife.ts:35-36`); status repeats an activation notice (`200-205`).
- **Ledger/NAV:** scouting fee debits `crop_protection`, credits cash (`src/farmbench/tools/registry/wildlife.ts:74-95`).
- **Source symbol:** `src/farmbench/engine/wildlife.ts#recordWildlifeObservation`; `#wildlifeObservation`.
- **Evidence class:** source-verified.

## Stage result

Scouting works and is disclosed, but it is a perverse opt-in: after the paid sighting, `wildlifeFieldFactor` applies seeded damage even if the agent buys no control. That is IC-62-1.

# Stage 5 - Wildfire events

## What works (source-verified)

- `createEventSystem` rolls catalog events including `wildfire_smoke` (annual probability 0.12) and exposes them through event state; `WILDFIRE_SMOKE_INDEX` raises the work-window smoke index for an active event, and the apiary tick checks for the active event directly when the cached window is absent.
- Active events are visible to the agent and affect multiple systems.
- Fire events can also open incidents and damage structures/machinery.

## Gaps for an agent

- The smoke event's duration/severity does not scale the apiary smoke index beyond a fixed `WILDFIRE_SMOKE_INDEX` - and the uniform daily draw dominates the index anyway (Low).
- No apiary notice is emitted when a smoke event is active (the work-window notice is generic) (Low).

## Verdict

**Functional**: wildfire smoke events fire and connect to the apiary through the smoke index.

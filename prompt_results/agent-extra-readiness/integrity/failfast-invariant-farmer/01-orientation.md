# Stage 1 — Orientation

## Question

Do observation tools surface the state and enabling tools before any mutation is attempted?

## Intended contract

`lat.md/invariants.md#Invariant hub:9-16` and `lat.md/tool-domains.md`: the agent should see state and enabling tools before acting.

## Evidence

- **Source-verified:** `src/farmbench/engine/observe.ts#buildObservation:2280-2286` (context + tail) is live via `observe.ts:676`; `src/farmbench/tools/input-schema-fallbacks.ts#ALIASES/...:439` is imported by `tools/registry.ts:12` to accept documented handler keys; `tools/registry/clock.ts` exposes phase/`end_phase`/`reflect` gates.
- **Source-verified:** tool results surface typed enabling hints, e.g. `PLANT_FIELD` → `NO_CAPABLE_EQUIPMENT{enablingTool:'configure_machine'}` (observed in the sibling wildlife probe) and `PHASE_NOT_ALLOWED{enablingTool:'advance_one_day'}` (`dispatcher.ts:1000-1013`).

## Verdict

**Works.** Orientation is observable; no finding at this stage.

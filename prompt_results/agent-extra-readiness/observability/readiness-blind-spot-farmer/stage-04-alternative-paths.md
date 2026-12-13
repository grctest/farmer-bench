# Stage 4 - Alternative paths

## Contract

When a capability is blocked (injury, no parlor, no water system, exhausted
operator), readiness should name a usable alternative tool rather than a dead
end (prompt lens; `lat.md/tools.md#Observations`).

## What works (source-verified)

- The **owner** slice carries `blockedCapabilities` and `alternatives`
  (`Observation.owner`, `src/farmbench/engine/observe.ts:2824-2839`), populated
  from `ownerStatusPayload`
  (`engine/wellbeing-system.ts#ownerStatusPayload`) and always derived.
- Crew rows carry the raw blockers that justify an alternative: injury,
  illness, `qualifiedOperations`, `parlorQualified`,
  `blockedHauls` with reasons and `activate_work_order`
  (`observe-views.ts:4003-4053,4102-4121`).
- Herd care rows carry disease/quarantine, housing headroom and withdrawal
  ticks, and handlers return structured `PREREQUISITE` data with an
  `enablingTool` (e.g. `animal-care.ts:417,559`;
  `registry-livestock.ts:2146`).

## What is broken or missing

- **R-02 (Medium):** `HerdCareObservation.blockedCapabilities`/`alternatives`
  (`observe.ts:1644-1647`) and the same pair on `CrewReadinessObservation`
  (1520-1522) are declared but never written anywhere in `src/`. Only the owner
  slice is populated (line 2831). The readiness projection therefore never
  names an alternative for a blocked crew or herd chore, even though the
  handler-level blockers and enabling tools exist.
- A blocked capability in a herd row is only inferable from `disease` or
  `withdrawalTicks`; there is no explicit `blockedCapabilities` list and no
  alternative such as `hire_worker`, `call_vet` or `buy_machine`.

## Evidence

| Claim | Source |
| --- | --- |
| Owner alternatives live | `observe.ts:2824-2839`; `wellbeing-system.ts#ownerStatusPayload` |
| Crew blockers live | `observe-views.ts:4003-4053,4102-4121` |
| Dead alternative fields | `observe.ts:1520-1522,1644-1647`; no writers in `src/` |
| Handler prerequisite data | `animal-care.ts:417,559`; `registry-livestock.ts:2146` |

Alternative-path behaviour in a live run: **not re-probed**.

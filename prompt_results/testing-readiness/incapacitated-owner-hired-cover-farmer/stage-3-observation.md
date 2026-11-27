# Stage 3 — Observation

**Verdict: GUARDED, with two documented gaps.**

## Intent

`lat.md/tools.md#Observations` says `buildObservation` projects owner work capability when an injury is active and a compact `readiness` view for delegation; `lat.md/community-welfare.md#Owner work capacity` says `buildObservation` adds an `owner` view with blocked capabilities and delegation alternatives; `lat.md/tool-catalog.md#Observation and memory` lists live owner-wellbeing reads. `lat.md/machinery-labor.md#Labor` says a fresh farm gets a `crewHint` pointing at `hire_worker`.

## What the code does

- `src/farmbench/engine/observe.ts#buildObservation:493` emits an `owner` object **only when** `ownerInjury` or `ownerLifecycle` exists (`:907-941`): `status`, `unavailable`, `recoveryDaysRemaining`, binary `laborFactor` (0 when unavailable/retired/deceased, else 1), `coverageHint` (only when coverage > 0), `blockedCapabilities`, and `alternatives` branching on `crewHired` exactly as the dispatcher does (`:933-938`).
- `readiness` is `{crew: crewReadiness, herdCare}` (`:898`); each crew entry carries role, skill, fatigue, managerId, morale, performance, certifications, spend limit and qualified operations.
- `crewHint` is unconditional when `crewHired === 0` (`:872-877`): `"crew: 0 hired — work with the owner or call hire_worker before delegating work"`.
- `src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload:430` publishes a richer payload (`condition`, `capacityMultiplier`, `severity`, `cause`, `blockedCapabilities`). It is used by `get_owner_status` in `src/farmbench/tools/registry/observe.ts:1303,1311` and `get_action_capacity` in `src/farmbench/tools/registry/scheduler.ts:181`, but **not** by `buildObservation`, which computes its own binary `laborFactor` instead.

## Runtime evidence (seed 1)

`probe2.ts` scenario A, immediately after the rolled injury with zero hired crew:

```
A obs.owner {"status":"active","unavailable":true,"recoveryDaysRemaining":21,
  "laborFactor":0,"coverageHint":"owner labor reduced; cover 100% with hired hands",
  "blockedCapabilities":["heavy_machinery"],"alternatives":["get_owner_status","end_day"]}
A obs.readiness {"crew":[],"herdCare":[]}
A obs.crewHired 0  crewHint "crew: 0 hired — work with the owner or call hire_worker before delegating work"
```

After two hires (`probe3.ts`):

```
obs.owner after hire {...,"alternatives":["assign_task","delegate_work_order","hire_worker"]}
obs.readiness.crew after hire [{"workerId":"W-1","role":"operator","skill":1,...,
  "qualifiedOperations":["till","plant",...]}]}
```

`get_owner_status` published the full payload both before and after injury (`probe1.ts`): `condition:'fit'|'unavailable'`, `capacityMultiplier:1|0`, `severity`, `cause`, `blockedCapabilities`. The owner view is rebuilt on every round because `buildObservation` runs per round, so "every round" holds **for injured/lifecycle states**; a healthy farm has no `owner` view at all.

## Lock/unlock ledger (observable state)

- `unavailable: true`, `laborFactor: 0`, `coverageHint` present, and blocked capabilities are shown from the roll until stage 6 stalls; no observation field reports `capacityMultiplier`, so the convalescent partial-capacity band is invisible.
- `readiness.crew` correctly gains hands after hire; it never includes the owner, so an owner-only farm sees an empty crew array with no owner-capacity line.

## Cross-relevance

- `agent-readiness-v2/solo-diy-farmer/findings-and-fixes.md#High` **S3**: convalescent `capacityMultiplier` is display-only — confirmed here (`buildObservation` uses a binary factor, and `ownerCapacityMultiplier` is only referenced by `ownerStatusPayload`).
- Same file **S8 (Medium)**: `crewHint` nudges a no-hire agent to hire and the owner view is conditional — both confirmed by probe output above.
- `agent-readiness-v2/large-crew-multi-foreman-farmer/findings-and-fixes.md` CF-7/NEW-3 note read-only `get_*` tools are blocked during reflection and delegation tools are hidden until first hire; these affect *when* the agent can observe, not the content of the observation, and are consistent with the crew-0 `alternatives` branch.

**Classification:** guarded for blocked-capability/alternative/crew visibility; **partial** for capacity fidelity and owner-only farms.

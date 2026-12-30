# 05 — Crew readiness

**Verdict: does not mirror herd care; it is a worker-skill summary plus an optional standing-duty roster.**

## Contract

- `lat.md/tools.md#Observations` — "A compact `readiness` view reports each employed hand's role, skill, fatigue and certifications alongside per-herd care-due reasons."
- `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` — the roster layer (`manage_workforce`, `standingDutiesFor`, `setStandingDuty`) books care duties against hands.

## Source trace

- `readiness.crew` is built at `src/farmbench/engine/observe-views.ts:7045` from
  `(state.labour?.workers ?? []).filter(employed)`. It emits `CrewReadinessObservation`
  (`src/farmbench/engine/observe.ts:2592`): role, skill, fatigue, morale, certifications,
  `dutyCount`, `overdueDutyIds`, `standingDuties` (from `standingDutiesFor(state)` at
  `observe-views.ts:7199`), night exposure, hauls, `blockedHauls`, etc.
- It **never reads `herdCare`, `careStatus`, or any `HerdState` field**. There is no join back to the
  herd chore that a hand could perform.
- `standingDuties` comes from `state.extendedSystems.standingDuties` (via
  `src/farmbench/engine/workforce.ts:220`), which is an opt-in roster seam; at seed 1 it is
  `undefined`, so `dutyCount` is 0 even when the herd has due chores.
- `blockedCapabilities` / `alternatives` on this row are also declared
  (`observe.ts:2646-2647`) and never written.

## Runtime probe (`probes/probe-07-crew-readiness.seed1.out`)

Seed 1, hire `W-1` (operator, skill 1.0):

```
crewRowsBeforeHire: 0
hire: { ok: true, code: "OK", workerId: "W-1" }
crewRowCount: 1
crewRow[0] = { workerId: "W-1", role: "operator", skill: 1, fatigue: 0,
               dutyCount: 0, overdueDutyIds: [], standingDuties: [],
               hasBlockedCapabilities: false, hasAlternatives: false }
herdCare[0] = { herdId: "H-001", due: ["feed_reserve_empty","water_reserve_empty"],
                dueDay: 1, enablingTool: "husbandry_task" }
```

After hiring, the crew row still says nothing about the herd's due feed/water. The two halos of the
same `readiness` object are disjoint.

## Per-phase observation

At every phase the same split holds: `crew` is worker-shaped, `herdCare` is herd-shaped, and the
only field that could connect them (`blockedCapabilities`/`alternatives`); is empty. A
text-only agent must infer the mapping from `role` and from the tool description text.

## Finding

- **F6 (Medium)** — crew readiness has no herd-care detail and no linkage to a due chore; a hand's
  capability cannot be matched to a herd reason from the readiness view alone.
- **F3 (High)** — the same dead `blockedCapabilities`/`alternatives` fields exist on this row.

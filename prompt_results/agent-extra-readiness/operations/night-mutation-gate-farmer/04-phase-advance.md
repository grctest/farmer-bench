# 04 — Phase advance

## Scope

Can the agent still advance out of Night while the gate is active?

## Contract

- `src/farmbench/runner/dispatcher.ts#invokeToolCore` exempts `end_phase` and
  `end_day` from the night gate (`name !== 'end_phase' && name !== 'end_day'`).
- `lat.md/simulation.md#Sleep and multi-day advance`: `end_phase` advances one
  phase; `advance_one_day` runs a full cascade; `end_day` closes a reflection
  window only.

## Runtime evidence (seed 1)

Surface probe (`probes/probe-night-gate-surface.seed1.out`), fresh Night clock:

```
end_day at night:          code=NOT_IN_REFLECTION status=rejected  phaseAfter=night
advance_one_day at night:  code=PHASE_NOT_ALLOWED  status=rejected  phaseAfter=night
end_phase at night:        code=OK                 status=ok        -> day=2 tick=4 phase=morning
```

- `end_phase` is the working escape: Night (tick 3) → Morning (tick 4),
  `stateChanged=true` (the night settlement ran).
- `end_day` is correctly refused outside reflection (`NOT_IN_REFLECTION`), with
  a hint naming `advance_one_day` as the general-purpose alternative.
- `advance_one_day` is declared `phase: 'M/A/E'`
  (`src/farmbench/tools/registry/labor.ts:867-879`), so at Night it is refused
  by `isToolAvailableInPhase` before the night gate.
- A batch may end with `end_phase` and leave Night (see
  [07-batch-probe.md](07-batch-probe.md)).

Multi-day probe (`probes/probe-night-gate-multiday.seed1.out`):

```
10-day walk: night mutation attempts=10 blocked=10 stateLeaks=0
day-365 night mutation: PHASE_NOT_ALLOWED stateChanged=false
day-365 night end_phase: OK clockAfter={"yearIndex":1,"day":1,"phase":"morning","ticks":1460}
```

The day-365 Night escape rolls the clock into the next crop year.

## What works

- `end_phase` always leaves Night, including across the year boundary.
- `end_day` stays correctly reflection-only.

## What is missing / misleading

- **Dead-end enabling hint.** Any tool declared `phase: 'M/A/E'` that is called
  at Night is refused at `dispatcher.ts:1218-1227` with
  `enablingTool: 'advance_one_day'`. At Night that hint is wrong twice over:
  `advance_one_day` is itself `M/A/E` and is refused with the *same* hint
  (`{"tool":"advance_one_day","phase":"night","declaredPhase":"M/A/E","enablingTool":"advance_one_day"}`),
  and the real escape is `end_phase`. The hint should be
  `phase === 'night' ? 'end_phase' : 'advance_one_day'`.
- Tools declared `phase: '*'` that reach the night gate get a good message
  ("night is non-interactive; commit actions before end_phase"), so the
  misleading hint applies to the M/A/E subset of the mutating surface (307 of
  the registry).

## Verdict

**Works; the phase-advance hint is a dead end.** Finding F4.

# Stage 2 — Accumulation (`PARASITE_GAIN_PER_GRAZE_DAY`)

**Question:** does `PARASITE_GAIN_PER_GRAZE_DAY` raise the persisted load from
real graze days?

**Evidence classes:** `source-verified` + `runtime-probed`
([probe-accumulation.seed1.out](probes/probe-accumulation.seed1.out))

## What works

- `PARASITE_GAIN_PER_GRAZE_DAY = 0.05` in
  [`src/farmbench/engine/grazing.ts:99`](../../../src/farmbench/engine/grazing.ts).
- `grazePaddock` (`grazing.ts:256`) adds
  `Math.min(1, paddock.parasiteLoad + PARASITE_GAIN_PER_GRAZE_DAY * demand.days)`
  (line 312) and resets `restDays: 0`.
- The public path is live: `graze_paddock` with `days: 7` on a 0.4-acre
  paddock moved the persisted load from `0` to `0.35` exactly
  (`probe-accumulation.seed1.out#afterGraze`), and `get_observation` shows
  `parasiteLoad: 0.35`, `daysToClean: 70` (probe-orientation).
- Seven-day cap is enforced (`days = clamp(1…7)`), so `graze_paddock` is the
  slow-drip route to load.

## What is broken for an agent

### 1. The documented rotate→graze loop is blocked (High)

`rotate_pasture` grazes the destination for one day and sets its `restDays` to
0 (`tools/registry/housing.ts:740–760`). On the next day the agent calling
`graze_paddock` on the same paddock is refused by `checkRotation`
(`grazing.ts:512`) because that gate reads the **current** paddock's
`restDays` (0) as if it were the entry gate (the gate is meant for the
*next* allocation, not the paddock the herd is already standing in).

Runtime: after `rotate_pasture` + `advance_one_day`,
`graze_paddock {paddockId: 'P-1', herdId: 'H-002', days: 7}` returned

```json
{"code":"HARNESS_ERROR","message":"tool graze_paddock returned unregistered result code PASTURE_REST_REQUIRED","harness":true}
```

(`probe-accumulation.seed1.out#grazeAfterRotate`). Note two defects at once:
the rest gate misfires on the occupied paddock **and** the plugin code is not
registered in `tools/tool-codes.ts`, so a well-formed refusal surfaces as a
harness fault on the attempt transcript.

The only reachable multi-day bout path is `move_herd` (assign to a paddock with
`restDays >= 21`, no grazing) followed by `graze_paddock`. That works, but it
is not the documented rotation flow and it is not discoverable from the
`rotate_pasture` description.
(`probe-accumulation.seed1.out` reaches load `0.35` through `move_herd`.)

### 2. Gain is tied to planned animal-days, not actual intake (Medium)

`grazePaddock` adds `PARASITE_GAIN_PER_GRAZE_DAY * demand.days`, where
`demand.days` is the caller's planned bout length, regardless of what was
actually eaten. Runtime: a 0.4-acre, 300 kg/ha paddock with 80 sheep and
`days: 7` produced `intakeKg 48.56` against `demandKg 1238.09`
(`overgrazed: true`, forage stripped to 0) and still added the full `0.35`
load (`gainTiedToPlannedDays: true`). An agent can therefore build full parasite
load from a bare paddock with almost no grazing.

### 3. No load ceiling / no days-grazed signal (Low)

Gain is capped at 1.0 and the per-call cap is 0.35, so a single bout can only
reach 0.35; sustained heavy grazing requires repeated public bouts, which
conflicts with the rest gate (finding 1).

## Outcome

**Live, with a blocked loop.** The gain constant and the persisted write work
and are observable; but the canonical rotate→graze sequence dies on the rest
gate with an unregistered harness code, the gain ignores actual intake, and
there is no exposed days-grazed counter.

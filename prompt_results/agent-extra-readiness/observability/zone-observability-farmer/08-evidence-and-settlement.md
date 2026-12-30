# 08 — Evidence and settlement

**Stage:** does a fixed-seed 365-day year produce observable evidence of
correct zone reads, or is the mechanic cosmetic?

## What is live

Zone observability reads state written by real systems, not static text:

- `scout_field` writes `zone.pestLevel` / `diseaseLevel` / `lastScoutedDay`
  (probe 05, `stateChanged: true`), and `advanceZoneTick` seeds the same
  channels from per-zone quality (`src/farmbench/engine/crop-zones.ts`,
  confirmed by `tests/unit/engine/zone-stress-producer.test.ts`).
- `get_zone_alerts` and `zoneBriefingAlerts` recompute from state on every
  read (`buildZoneAlerts` is a pure reader), so the cause chain tracks the
  state (probe 05: `no zone scout on record` → `last scouted y0d1`).
- `criticalWakeAlerts`/`shouldWakeEarlyForAlerts`/`quietDayHint` are wired
  into `end_phase` (`registry/clock.ts`), `phase-advance.ts`,
  `phase-controller.ts` and `dispatcher.ts`. Probe 06 shows a stressed copy
  produces `criticalWakeAlertIds: ['ZONE_STRESS_ALERT:F-001:Z-01']`,
  `shouldWakeEarlyForAlerts(..., 'critical') === true` and
  `shouldWakeEarlyForAlerts(..., 'none') === false`. A zone alert therefore
  changes when the agent wakes from a multi-day sleep — it is not cosmetic.

## One-day live probe

`probes/probe-06-short-lifecycle.seed1.ts` (output in
`probes/probe-06-short-lifecycle.seed1.out`) ran a real fixed-seed session:

- Start: `yearIndex 0, day 1, morning, ticks 0`,
  `stateHash 05f4e207…f490c29`; `get_zone_detail` / `get_grid_status` /
  `get_zone_alerts` / `get_herd_status detail=individual` all `OK`;
  zone cells total = 80,900.
- `advance_one_day`: `OK`, **16,690 ms**, clock → `day 2, morning, ticks 4`;
  `stateHash` changed to `23f7d9e4…ddcb05`; zone detail still `OK`,
  `cellsTotal` unchanged (80,900), alerts still 0 (no crop in seed-1 start,
  so no zone stress exists to alert on).
- `quietDayHint` returned the quiet-day message at day 2.

This proves the clock/phases/observation refresh compose with the zone readers
on a real dispatch session; the zero alert count is expected on an unplanted
start state.

## Year-scale evidence

A full 365-day seed-1 dispatcher run was **not executed**: one day cost 16.7 s
(probe 06), and the committed bench records `tickP95Ms = 6,265.16` over 1,460
ticks (`realism/baseline/2026-12-01/baseline.perf.json`). That file is the
committed seed-1 year-scale artifact for the single realism mode:

```
seed: "1"
fullYear: { ticks: 1460, singleMode: { cellM: 1, zonesEnabled: true, gridEnabled: true },
            finalStateHash: "a8713b8ee93cd68b6377f7e9e52b8a4f5f1453fe94cc614e2800347d8c1e54c8" }
```

It does not contain an alert/read timeline, so year-scale zone-alert correctness
is supported only by source tracing of the per-tick producers
(`advanceZoneTick`, `applyGridTickToState`, `scout_field`) plus the 1-day probe,
not by a re-run full year. This limitation is recorded in
[verification.md](verification.md).

## Is it cosmetic?

No. The mechanics are causally wired: zone stress is produced by the zone tick
and scouting, alerts are recomputed from that state and preserve cause chains,
the alert carries a validated enabling tool, and critical zone alerts interrupt
multi-day sleep. The gap is the zone-only-stand `scout_field` dead end
([07-action.md](07-action.md)), not a cosmetic observability shell.

## Verdict

**PASS on live wiring and state-derived evidence; year-scale not re-probed.**
A shorter fixed-seed probe plus the committed seed-1 full-year artifact and
source trace are the evidence base for the 365-day claim.


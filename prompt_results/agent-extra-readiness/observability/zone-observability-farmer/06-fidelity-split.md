# 06 — Fidelity split (legacy data shape)

**Stage:** confirm these slices are empty in the legacy data shape and
observations are unchanged.

## Source trace

- [`src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts`](/workspace/farmer-bench/src/farmbench/engine/realism/zone-observation.ts:53)
  reads `buildZoneAlerts(state)`; on a state with no zones, cohorts, tracked
  individuals or work-order zone progress it returns `[]`.
- The module header itself warns that the legacy shapes are **not** byte
  identical in two edge cases: “a treated herd with no tracked individuals
  still raises WITHDRAWAL_ACTIVE, and a work order with coverage still yields a
  doneAcres slice”.
- [`#zoneWorkOrderSlice`](/workspace/farmer-bench/src/farmbench/engine/realism/zone-observation.ts:39)
  spreads `doneAcres: order.coverage.doneAcres` into every work-order
  observation at
  [`observe-views.ts:7424`](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:7424),
  regardless of whether the order or field has any zone detail.
- [`zone-observability.ts#buildZoneAlerts`](/workspace/farmer-bench/src/farmbench/engine/zone-observability.ts:660)
  emits the legacy `WITHDRAWAL_ACTIVE` branch when `herd.treatments.length > 0`
  and `herd.individuals` is empty.

## What the probe shows

`probes/probe-04-fidelity-split.seed1.ts` (output in
`probes/probe-04-fidelity-split.seed1.out`) stripped zones, grid, cohorts,
individuals, treatments and work orders from the seed-1 state:

**Clean legacy shape (no zone/pen detail, no treatments, no work orders):**

```
buildZoneAlerts: 0
zoneBriefingAlerts: 0
observationHasCauseChainAlerts: false
```

That is the additive guarantee holding on the pristine shape.

**Legacy work order with coverage (`{doneAcres: 20}`, no zones):**

```
zoneWorkOrderSlice: { doneAcres: 20 }
observation.workOrders[0].doneAcres: 20
```

The work-order observation gains a realism-module slice (`doneAcres`) that
would not exist if the module were absent, so the observation is not
byte-identical.

**Legacy treated herd with no individuals:**

```
buildZoneAlerts: [WITHDRAWAL_ACTIVE:H-001, critical]
zoneBriefingAlerts: [WITHDRAWAL_ACTIVE:H-001, nativeSeverity: critical]
```

A zone/pen briefing alert appears on a state that has no pen detail at all.

## Why this matters for an agent

An agent running a legacy-shaped save (or any state where a herd has a
group-level treatment record but no individual roster) gets a pen alert with no
pen record to look at; `get_herd_status detail=individual` will be the only
way to discover it. Similarly, any work order with coverage always carries
`doneAcres`, which is fine additively but contradicts the “byte-identical
legacy shape” claim the prompt asks to confirm.

## Verdict

**PARTIAL.** The clean legacy shape is additive and empty, as documented; two
edge cases leak realism slices into observations, exactly as the module header
predicts. Fixes in [findings-and-fixes.md](findings-and-fixes.md) (F2).


**Post-fix note (2026-12-31):** resolved — legacy covered work orders no longer
publish `doneAcres` (gated on `zoneId`/`zoneProgress`) and legacy treated herds
without `cohorts`/`individuals` no longer raise `WITHDRAWAL_ACTIVE`. Re-run
probe-04 shows `zoneWorkOrderSlice: {}` and empty zone alerts/briefing. See
[findings-and-fixes.md](findings-and-fixes.md#implementation-status).

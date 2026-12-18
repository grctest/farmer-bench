# Stage 2 — Retention

**Question:** Does `controlledDrainageRetention` grow with days blocked and bound the retained share from state?

**Verdict: PARTIAL.** The function grows with days since the outlet was **set to controlled** and is bounded in `[0.35, 0.6]`; it is zero for a free outlet. It does **not** track days blocked (there is no such field) and does not read soil water or weather. Two Medium findings apply: F1 and F2.

## Intent from the docs

- `lat.md/land-water.md#Water operations`: "setDrainageOutlet writes a controlled-drainage setting on the field"; "The block/unblock path reaches `setOutletBlocked`".
- `lat.md/weather.md#Per-field weather and soil settlement`: "`controlledDrainageRetention` modulates drainage" and is listed as the retention consumer in the soil-water path.
- `lat.md/land-water.md#Drainage`: `effectiveDrainageCoefficientMmPerDay` scales for "a blocked outlet and ... retention" — the design intent is that both management levers throttle flow.

## Source-verified behaviour

`src/farmbench/engine/water-operations.ts#controlledDrainageRetention` (lines 794–807):

```ts
if (drainage?.outletControl !== 'controlled') return 0;
const setDay = drainage.outletSetDay ?? currentDay;
const age = Math.max(0, currentDay - setDay);
return Math.min(0.6, 0.35 + Math.min(age, 30) / 100);
```

- For `outletControl !== 'controlled'` it returns exactly `0`; a blocked-but-free outlet gets **no** retention.
- For a controlled outlet the share starts at `0.35` and rises `0.01`/day for up to 30 days, then is capped at `0.6`. It is bounded and state-derived only from `outletSetDay`.
- What is actually persisted by `setDrainageOutlet` (lines 745–763) is `outletControl: mode` and `outletSetDay: state.clock.day`. Blocking (`setDrainageBlocked`, lines 766–790; registry 304–345) persists only `outletBlocked` and never stamps a day. `FieldDrainage` (tile-drainage.ts lines 28–67) has no `blockedDay`/`outletBlockedDay` field.

Therefore the prompt's precise claim — "a **blocked** tile outlet retains a growing share of rainfall" — is not literally implemented: the growing share belongs to the separate controlled-outlet mode, and the blocked flag is a constant throttle (F1).

## The coefficient path freezes the growth

`src/farmbench/engine/tile-drainage.ts#outletControlFactor` (lines 8–18):

```ts
if (field.outletControl !== 'controlled') return 1;
const retention = controlledDrainageRetention(
  field, currentDay ?? field.outletSetDay ?? 0,
);
return Math.max(0, 1 - retention);
```

`effectiveDrainageCoefficientMmPerDay` calls `outletControlFactor(field)` **without** `currentDay` (line 193), so `currentDay` defaults to `field.outletSetDay` and `age = 0` — the coefficient always uses the initial `0.35` retention (factor `0.65`), never the grown `0.6`. The day-varying retention reaches only the soil-water surplus path in `settleFieldWeatherAndSoil`, which calls `controlledDrainageRetention(field.drainage, context.completedClock.day)` with the real day (F2).

## Fixed blocked-outlet derate

`effectiveDrainageCoefficientMmPerDay` (lines 185–203) applies:

```
design × condition × blowout(0.15|1) × outlet(0.25=blocked|1) × control × assetService
```

The `0.25` is a literal; it does not depend on days blocked, ponding or soil water. This is the caveat carried in the prompt's "Current implementation notes" and remains present.

## What works

- Retention is a real, bounded, state-derived factor; zero for a free outlet, growing with controlled-outlet age.
- Outlet mode and blocked flag both mutate persisted field state through the public `manage_water_ops` tool (see 03-physics.md).

## How to fix

1. Add `outletBlockedDay?: number` to `FieldDrainage`; persist the absolute ordinal when `manage_water_ops block/unblock` fires.
2. Replace the `0.25` literal with a throttle derived from `daysBlocked` and ponding/soil water, e.g. reuse `controlledDrainageRetention` on the blocked seam.
3. Thread `currentDay` from the clock through `effectiveDrainageCoefficientMmPerDay` → `outletControlFactor` so the growing retention reaches the coefficient.
4. Extend `controlledDrainageRetention` to scale with soil water relative to field capacity (a dry day should not retain the same share as a downpour).

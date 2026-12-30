# Stage 6 — NAV aggregation

## Scope

Trace `collectRawSums`; does the repaired machine value enter the machinery
bucket?

## Verdict

**Yes, and the suspected seam is refuted — the machinery bucket uses live
condition-scaled `resaleValueCents`, not purchase cost or stale book value.**

`collectRawSums` (`src/farmbench/engine/scoring.ts#collectRawSums`) computes:

```ts
const machinery = state.machinery.machines.reduce(
  (total, machine) => total + machine.resaleValueCents,
  0,
);
```

`machine.resaleValueCents` is the condition-scaled, hours/age- and
haircut-adjusted figure written by `withRecomputedResale` on every condition
change. `fullConditionValueCents` and `machineBookValueCents` are **not** used in
the machinery bucket (`grep` over `scoring.ts` shows no reference to either).

Live callers / chain:

- `collectRawSums` ← `navCore` ← `computeNav` / forced-liquidation breakdown.
- `computeNav` is the scored NAV; `get_nav_breakdown` reports the same
  `components` (`machinery` among them).
- Seed-1 probe: after the +35 dealer repair, `computeNav(st).machinery` rose from
  5,130,000c to 5,233,846c and `total` rose 63,606c — exactly the resize of the
  repaired machine's `resaleValueCents`.

## What works

- Repaired value fully enters the machinery bucket.
- The bucket is priced from the live condition write, not book value.
- `get_nav_breakdown` reconciles with `computeNav`.

## What is broken

- `collectRawSums` trusts the persisted `resaleValueCents` and does not re-derive
  it against the current clock. For a machine whose only change is calendar age
  (bulk_tank) NAV goes stale between condition writes; for everything else the
  value is stable because age is minted from hours at the last condition write.
- Because the repair quote is cheaper than the uplift (see stage 5), the
  machinery bucket grows faster than cash falls — the NAV gain is real and
  unfunded.

## Fixes

- Recompute the machinery mark at NAV time from `realisticResaleValueCents(machine,
  machine.condition, state.clock)` rather than trusting the persisted field, so
  age and hours cannot drift out of NAV (this also removes the need for the
  stamping contract).
- Fix the repair quote basis (stage 5) so NAV growth is funded.

## Evidence

| Claim | Evidence |
|---|---|
| Machinery bucket sums `resaleValueCents` | `source-verified` — `scoring.ts#collectRawSums` |
| `fullConditionValueCents` / book not used in NAV | `source-verified` — grep over `scoring.ts` |
| Repaired value enters NAV (+63,606c total) | `runtime-probed` (`--seed 1`) |
| `get_nav_breakdown` reconciles | `runtime-probed` (`--seed 1`) |

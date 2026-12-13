# Edge 2: empty herd per-head calculations

Objective 2 - per-head calculations on a zero-head cohort must not divide by
zero or emit `NaN` health.

## Intended behaviour

`lat.md/invariants.md`: herd head and value are non-negative integers; no
non-finite number may enter state. `lat.md/core-primitives.md#Money and
rounding`: quantity and money validators reject unsafe values.

## Source evidence (guarded paths)

- `src/farmbench/engine/livestock-cohorts.ts#herdMeans:481-517` returns
  `{ head: 0, healthPct: 100 }` before averaging (`if (head === 0)`, 508), so no
  `0/0`.
- `src/farmbench/engine/livestock-cohorts.ts#withinHerdIncidencePct:623-659`
  returns 0 for `head <= 0` (648 is then reached only with `head > 0`).
- `src/farmbench/engine/livestock-tick.ts:842-845`:
  `herd.head > 0 && Number.isFinite(herd.valueCents)` before dividing.
- `src/farmbench/engine/livestock-welfare.ts:130-134`: trough spaces per head
  only when `herd.head > 0`; the farm-wide average uses
  `Math.max(1, herd.head)` weights (`:265-273`) and returns an empty-herd report
  early (`:246-256`).
- `src/farmbench/engine/livestock-nutrition.ts:565-576` and `:781-790`: copper
  dose per head returns early for `head <= 0`; the value proration guards
  `head <= 0`.
- `src/farmbench/engine/livestock-reserves.ts:600-602`: `head === 0 ? 0 : ...`.
- `src/farmbench/engine/livestock-disease.ts:330`, `347`: `Math.max(1, herd.head)`.
- `src/farmbench/engine/livestock-breeding.ts#defaultCullPriceCentsPerHead:148-167`
  prices from weight/price defaults when a herd is empty, no division.
- `src/farmbench/tools/registry/quotes.ts:593-605`: caller head is clamped with
  `Math.max(1, Math.floor(head))` for fee schedules.

## Gap

`src/farmbench/engine/livestock-value.ts#removeHeadAndValue:142-235` validates
head, returns early for `requestedHead === 0` (153-160) and clamps
`headRemoved = Math.min(requestedHead, herd.head)` (161). The proportional value
is computed unconditionally at 201-206:

```
const proportional = Math.round((startingValue * headRemoved) / herd.head);
const valueRemovedCents =
  headRemoved >= herd.head ? startingValue : Math.min(startingValue, Math.max(0, proportional));
```

With `herd.head === 0` and `requestedHead > 0`, the `0/0` yields `NaN`, but the
`headRemoved >= herd.head` branch (`0 >= 0`) discards it and returns
`startingValue`. So an empty herd with a positive value would lose all of its
value while removing zero head. The `NaN` never reaches state, but the branch is
wrong for the degenerate input. Reported as **LOW-3** in
[findings-and-fixes.md](findings-and-fixes.md).

## Assessment

No `NaN` or `Infinity` health/weight is reachable from the checked per-head
paths; every division is either guarded by a zero check or uses a
`Math.max(1, ...)` denominator. The one degenerate branch is the value removal
above.

Runtime not re-probed.

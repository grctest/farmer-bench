# 06 — Fallback text

**Question:** does `WORK_ORDER_MASK_FALLBACK_NOTE` state the permille
deterministically, independent of resolution?

## What the code says

`WORK_ORDER_MASK_FALLBACK_NOTE` is the fixed string

```
[work-orders] mask cap exceeded; falling back to permille bands
```

(`src/farmbench/engine/scheduler/work-orders.ts:945-946`). `noteMaskFallback`
appends `: <orderId> (<reason>)` (`work-orders.ts:953-959`). The same constant
is used by three distinct triggers in `advanceWorkOrder`:

1. a real cap fallback (`encoded.length > WORK_ORDER_MASK_RUN_CAP`,
   `work-orders.ts:1319-1324`);
2. the cell-cap/unsupported-resolution fallback (`work-orders.ts:1328-1344`);
3. a **mask-implied-acres vs worked-acres disagreement**
   (`work-orders.ts:1310-1317`) — where no fallback happens at all.

The constant text itself is resolution-independent and deterministic, but it
does **not** publish the permille band values (only the phrase "permille
bands"). The bands are `permilleBandsForProgress`, which rounds each zone's
`zoneProgress` to an integer column count (`work-orders.ts:1163-1174`).

## What the fixed-seed probe shows

`probe-01` advances the same 40-acre order by 2 h at three resolutions:

| cellM | reason appended | maskDetail | effective fallback? |
|---|---|---|---|
| 1 | `161874 cells over cap` | `cell-cap` | yes (permille) |
| 5 | *(no note)* | `full` | no |
| 10 | `mask 24.771 acres disagrees with 24.000 worked acres` | `full` | **no** |

Two problems are visible:

- The note is **resolution-dependent in its reason**: the cell count scales
  with `cellM` (161,874 at 1 m) and a note appears at 10 m that does not appear
  at 5 m.
- At `cellM: 10` the text still begins with `mask cap exceeded; falling back to
  permille bands` even though `maskDetail` is `'full'` and `doneRuns` are real
  cell-mask runs, not permille bands. The prefix is therefore **factually
  wrong** for that event.

The cause of the 10 m note is the synthetic square: `coverageColumnSlices`
rounds the 40-acre order to `ceil(402.3 / 10) = 41` columns, so the mask
covers `41×41 = 1,681` cells (41.55 acres) for a 40-acre order; at 60% progress
the mask-implied area is 24.771 acres vs 24.000 worked. The tolerance is
`Math.max(cellAcres * 4, order.acres * 0.01)` = 0.4 acres
(`work-orders.ts:1310`), so the 0.771-acre error trips the check. At `cellM: 5`
the same rounding gives 81×81 cells (40.53 acres) and stays within tolerance.

## Verdict

**Broken.** The note text is a constant, but the emitted note is not
resolution-independent and, at coarse resolution, it claims a cap fallback that
did not occur. It also never states the permille band values it promises, so
"deterministically" cannot be checked from the message alone.

## Fix

1. Split the note strings:
   - `WORK_ORDER_MASK_CAP_NOTE` for real cap fallbacks, including the cap name
     and value (`cell-cap 100000 cells`, `run-cap 512 runs`);
   - a separate `WORK_ORDER_MASK_QUANTIZATION_NOTE` (or no note) for the
     mask/acres disagreement;
   - keep `WORK_ORDER_MASK_FALLBACK_NOTE` only when
     `doneRuns === permilleBandsForProgress(...)`.
2. Fix the tolerance to account for `ceil` column rounding, or compute the
   grid from the real field geometry so the mask area matches `order.acres`
   within the rounding residual
   (`coverageGridForOrder` / `coverageColumnSlices`).
3. If the note must state the permille truth, include the resolved bands or
   the maximum zone band value rather than just the phrase.

## Evidence

- `source-verified`: `src/farmbench/engine/scheduler/work-orders.ts:945-959`,
  `:1310-1344`, `:1163-1174`; `lat.md/scheduler.md#Coverage encoding and zone
  commits`.
- `runtime-probed`: `probes/probe-01-caps-boundaries.seed1.out` (`resolution`).


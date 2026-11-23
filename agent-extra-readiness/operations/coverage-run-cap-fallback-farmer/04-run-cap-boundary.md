# Stage 4 — Run-cap boundary

## Question

At `WORK_ORDER_MASK_RUN_CAP` merged runs, is the permille fallback note logged — as `lat.md/scheduler.md#Coverage encoding and zone commits` claims?

## Intended contract

`lat.md/scheduler.md:21-23`: "Masks are run-length encoded up to `WORK_ORDER_MASK_RUN_CAP`, beyond which legacy permille bands are used with a logged fallback."

`src/farmbench/engine/scheduler/work-orders.ts:624`: `WORK_ORDER_MASK_RUN_CAP = 512`. The branch is at `:878-884`:
```
const encoded = encodeMaskRuns(grid, mask);
if (encoded.length > WORK_ORDER_MASK_RUN_CAP) {
  noteMaskFallback(order.id, `${encoded.length} runs over cap`, onNote);
  doneRuns = permilleBandsForProgress(zones, zoneProgress);
} else doneRuns = encoded;
```

## Observed (seed 1)

The branch is **unreachable** for any grid the engine will actually build.

`coverageGridForOrder` (`:652-665`) synthesizes a square grid (`widthM === heightM === sqrt(acres*4046.86)`) and returns `null` when `grid.cells > 100_000`. For a square, `cells ≈ cols²`, so an accepted grid has `cols ≤ ~316`. `encodeMaskRuns` emits at most one run per worked column, and in practice far fewer after row-merging. Probe results:

- `probe-mask.out`: across all 39 `(cellM, acres)` combinations that produced a non-null grid (cellM 1/5/10, acres 1…1280), `maxEncodedRuns.runs = 1`, `runCapReachable: false`. Largest accepted grid: `cellM:1, 20 acres → 285×285 = 81,225 cells`.
- `probe-runcap.out`, tool-realistic orders (6 zones, the `FIELD_ZONES_MAX` limit from `lat.md/spatial-realism.md#Field zones`, staggered progress): `maxRuns6Zones = 6` for every accepted grid; all `cellM:1` fields ≥40 acres returned `grid:null`.
- `probe-runcap.out`, generous engine-level zones on a 285-column grid: 12/32/100/256/300/400 zones produced 12/32/100/256/269/242 runs — capped by `cols=285`, never near 512.
- `probe-runcap.out#noteReasons`: `runCapReasonSeen: false`; the only reason string observed was `"… cells over cap"`. No test in the repo exercises the run cap either (`tests/unit/engine/work-orders-zones.test.ts:635-684` tests only the cell cap).

Even if `onNote` were wired (stage 6/F1), this note can never fire: the 100k cell cap always trips first. The documented "run-cap-triggered fallback" is dead code.

## What works

- The comparison itself is correct (`encoded.length > 512`), and the fallback conversion `permilleBandsForProgress` is deterministic when the branch is entered.
- `WORK_ORDER_MASK_RUN_CAP` is exported from `src/farmbench/public/engine-operations.ts` / `engine.ts`? No — only `advanceWorkOrder` is re-exported (F1/F5 surface gap); the constant is available internally and to tests.

## What is broken / missing

- F2: the run-cap fallback is unreachable because of square-grid cell-cap precedence; `512` is a dead threshold. This directly contradicts the audit premise that the fallback is run-cap-driven.
- F1: even if reachable, `noteMaskFallback` only emits when the caller passes `onNote`, and neither live caller does.

## Fix

Either (a) lower `WORK_ORDER_MASK_RUN_CAP` to a value reachable below the cell cap (e.g. 32–64) and add a seed-1 regression probe that reaches it, or (b) delete the branch and correct `lat.md/scheduler.md#Coverage encoding and zone commits` to say the fallback is cell-cap-driven. If real field geometry is later passed (F6), re-derive both caps so the intended precedence is explicit. Always thread `onNote` (F1).

## Evidence citations

`src/farmbench/engine/scheduler/work-orders.ts:624,652-665,732-763,878-884`; `src/farmbench/engine/spatial/grid.ts:45-79`; probes `probe-mask.out` fields `maxEncodedRuns`, `probe-runcap.out` fields `realistic6Zones`, `manyZones`, `noteReasons`; `lat.md/scheduler.md:19-23`; `tests/unit/engine/work-orders-zones.test.ts:635-684`.

# 05 — Run cap (512 encoded runs)

## Question

Push encoded runs past `WORK_ORDER_MASK_RUN_CAP` (512): does `onNote` receive `WORK_ORDER_MASK_FALLBACK_NOTE` and progress fall back to permille bands?

## Contract in the docs

- `lat.md/scheduler.md#Coverage encoding and zone commits`: "Masks are run-length encoded up to `WORK_ORDER_MASK_RUN_CAP`, beyond which legacy permille bands are used with a logged fallback. Progress is acres-exact (`progressPct = doneAcres / acres * 100`)."
- `lat.md/scheduler.md#Coverage and zones`: caps are a risk control, not a semantic change; acres math is unchanged on both paths; `WORK_ORDER_MASK_RUN_CAP` is 512 merged runs.
- `lat.md/spatial-internals.md#Coverage masks`: `assertCoverageInvariants` accepts both legacy permille bands and true cell-mask runs; `WORK_ORDER_MASK_CELL_CAP` is the bound on stored run coordinates.
- Prompt's suspected seam: "the logged permille fallback is driven by the 512-run / 100000-cell caps, not by raster resolution."

## Source trace

- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_RUN_CAP = 512` (L935).
- `#WORK_ORDER_MASK_FALLBACK_NOTE = '[work-orders] mask cap exceeded; falling back to permille bands'` (L945).
- `#noteMaskFallback` (L952) calls the caller-supplied `onNote` with `${WORK_ORDER_MASK_FALLBACK_NOTE}: ${orderId} (${reason})`.
- `#advanceWorkOrder` (L1319–1322): `const encoded = encodeMaskRuns(grid, mask); if (encoded.length > WORK_ORDER_MASK_RUN_CAP) { noteMaskFallback(order.id, `${encoded.length} runs over cap`, onNote); doneRuns = permilleBandsForProgress(...); maskDetail = 'run-cap'; }`.
- `#permilleBandsForProgress` (L1158): one run per zone, `r1 = index + 1`, `c1 = round(zoneProgress)`.
- Live sink: `src/farmbench/engine/scheduler/index.ts#runScheduler` (L1137–1145) passes an `onNote` callback that pushes a `WORK_ORDER_MASK_FALLBACK` emit effect (becomes a state notice via `applyEffects`). So the fallback is not silent in live dispatch.
- `#workOrderCoverageNote` (L1459) maps `maskDetail === 'run-cap'` to `{ mapState: 'simplified', reason: 'run-cap', capValue: 512 }`, which `observe-views.ts#workOrderCoverageSlice` exposes as `coverageNote` in `get_observation`.

## Probe observations (`--seed 1`)

`probes/probe-sorting-rasterization.seed1.ts#runCap` builds a synthetic 200-zone, 9.884-acre order at `cellM = 1` (grid 200×200 = 40,000 cells, below the cell cap) with a pseudo-random per-zone progress pattern (`((zone * 73 + 17) % 100) + 1`):

- Encoded runs: **7,919** (cap 512).
- `onNote` received `[work-orders] mask cap exceeded; falling back to permille bands: WO-RUNCAP (7919 runs over cap)` (`noteEmitted: true`).
- `maskDetail: "run-cap"`, `coverageNote: { mapState: "simplified", reason: "run-cap", capValue: 512 }`.
- `doneRuns` equals `permilleBandsForProgress(zones, zoneProgress)` exactly (`doneRunsEqualsPermille: true`).
- Acres math stays exact: `doneAcres: 4.99162870563674` before the tiny post-advance fill; `progressPct: 50.50101171410587`; `assertCoverageInvariants` accepts (`invariants: "ok"`).
- Resolution control: the same 200-zone pattern at `cellM = 5` (grid 40×40 = 1,600 cells) encodes **389** runs (< 512) and stays `maskDetail: "full"`. The only note there was the unrelated mask-vs-acres sanity note. So the fallback is driven by the run cap, not by resolution.

## Reachability on the public tool surface

On seed 1 the only field is `F-001` (40 acres, 2 persisted zones `Z-01`/`Z-02` 20 acres each). `start_work_order` resolves zones only from persisted field zones, so a tool-created zoned order has at most 2 zones. With 2 zones and ≤ 316 rows at `cellM = 1`, a tool-created order produces at most a handful of runs; the probe's live 40-acre `cellM = 1` order produced **2** runs (and hit the cell cap, not the run cap) and the `cellM = 5` order produced 2 runs. **The 512-run cap is therefore correct and live in the helper, but not reachable through the public tool surface on the shipped farm**, because the run count scales with the number of distinct zone-progress boundaries. Only synthetic/persisted zone plans with dozens of varying-progress zones cross it.

## Verdict for this stage

**Pass for the mechanism; not reachable in normal tool play.** Crossing 512 runs emits the exact `WORK_ORDER_MASK_FALLBACK_NOTE`, switches to permille bands, publishes a `run-cap` coverage note, and leaves acres-exact progress unchanged. With the shipped 2-zone field, normal orders never approach the cap.

## Evidence

- `probes/probe-sorting-rasterization.seed1.ts` → `.out` (`runCap`, `runCapResolutionControl`).
- Source: `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_RUN_CAP`, `#WORK_ORDER_MASK_FALLBACK_NOTE`, `#noteMaskFallback`, `#advanceWorkOrder`, `#permilleBandsForProgress`, `#workOrderCoverageNote`; `src/farmbench/engine/scheduler/index.ts#runScheduler` (onNote sink) and `#applyEffects` (`src/farmbench/engine/effects.ts`).
- Test: `tests/unit/engine/p2-capacity-night-controls.test.ts` ("the live scheduler surfaces the fallback as an agent-visible notice") and `tests/unit/engine/work-orders-zones.test.ts` (pass).


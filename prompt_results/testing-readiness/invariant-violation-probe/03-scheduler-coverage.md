# 03 — Scheduler: coverage invariants and RLE fallback

## What the docs require

- `lat.md/scheduler.md` (`Coverage encoding and zone commits`, lines 37-41)
  says masks are run-length encoded up to `WORK_ORDER_MASK_RUN_CAP` (512),
  beyond which legacy permille bands are used with a logged fallback.
  Progress is acres-exact, and `assertCoverageInvariants` checks runs are
  sorted and non-overlapping.
- `lat.md/simulation.md` (`Tick ordering`) says the hub runs invariant checks
  after each validated tick.

## Guards inspected

| Guard | Source | Behaviour |
|---|---|---|
| `assertCoverageInvariants` | `src/farmbench/engine/scheduler/work-orders.ts:1491` | Bounds `doneAcres` (0..order.acres), enforces derived progress match, caps run count at 512, validates rectangle shape, caps total cells at 100,000, enforces sorted non-overlapping runs, bounds `zoneProgress` 0..100. |
| Hub coverage bridge | `src/farmbench/engine/state/invariants.ts:233` | Calls `assertCoverageInvariants` for every order with `coverage`, wrapping RangeErrors into a domain-specific `TypeError`. |
| `noteMaskFallback` | `src/farmbench/engine/scheduler/work-orders.ts:956` | Emits `WORK_ORDER_MASK_FALLBACK_NOTE` through the caller's `onNote` sink. |
| `createSchedulerSystem` | `src/farmbench/engine/scheduler/index.ts:1131` | Redirects `onNote` into an `emit` effect with code `WORK_ORDER_MASK_FALLBACK`. |

## Runtime probes (`runtime-probed`)

| Probe | Guard fired | Returned code / error | Verdict |
|---|---|---|---|
| Valid single run | `assertCoverageInvariants` | no throw | pass |
| Runs out of order | `assertCoverageInvariants` | `RangeError: coverage runs must be sorted and non-overlapping` | rejected |
| Partially overlapping runs | `assertCoverageInvariants` | `RangeError: coverage runs must be sorted and non-overlapping` | rejected |
| Narrow run nested in a wider run | `assertCoverageInvariants` | `RangeError: coverage runs must be sorted and non-overlapping` | rejected |
| 513 runs (> run cap 512) | `assertCoverageInvariants` | `RangeError: coverage runs exceed the run cap` | rejected |
| Single run 400×300 cells (> 100,000 area cap) | `assertCoverageInvariants` | `RangeError: coverage run area exceeds the cell cap` | rejected |
| Empty rectangle (`r1 = r0`) | `assertCoverageInvariants` | `RangeError: coverage runs must be valid non-empty rectangles` | rejected |
| `doneAcres = 11` on a 10-acre order | `assertCoverageInvariants` | `RangeError: coverage doneAcres must be within [0, orderAcres]` | rejected |
| `progressPct = 99` with 20% done | `assertCoverageInvariants` | `RangeError: progressPct must equal doneAcres/orderAcres*100` | rejected |
| `zoneProgress.Z1 = 101` | `assertCoverageInvariants` | `RangeError: zone progress for Z1 must be within 0..100` | rejected |
| 40-acre, 1 m cell order advanced past 100k cells | `advanceWorkOrder` → fallback | `maskDetail: "cell-cap"`; note contains `WORK_ORDER_MASK_FALLBACK_NOTE`; `doneRuns` valid | fallback logged, not silent |
| RLE run cap logic in existing test tree | `advanceWorkOrder` → fallback | `maskDetail: "run-cap"` with note; see `tests/unit/engine/work-orders-zones.test.ts` | source-verified |

## Observations

1. **Coverage rejection is complete for the geometric cases.** Sorting,
   overlap, nesting, run count, cell area, empty rectangles, progress math and
   zone progress all reject with precise RangeError messages.
2. **Fallback is logged, not silent.** When the cell cap is exceeded,
   `advanceWorkOrder` switches to permille bands, sets `maskDetail: "cell-cap"`,
   and invokes the note sink. The scheduler engine turns that into an
   `emit` effect (`WORK_ORDER_MASK_FALLBACK`), which is surfaced by the
   effect/notice stream. The note is not routed through
   `recordFallbackWarning` (the AsyncLocalStorage warning sink in
   `core/fallback-warnings.ts`), so external attempt manifests only see it if
   they consume the scheduler effect stream. This is a telemetry-path
   difference worth noting, not a corruption bug.
3. **Minor validation gap (F4).** `assertCoverageInvariants` does not validate
   `coverage.maskDetail` (its allowed enum values) or `coverage.cellM`
   (published values 1/5/10). A forged state can mark `maskDetail: "full"`
   while carrying legacy permille runs, or supply an unsupported `cellM`, and
   still pass the hub. `workOrderCoverageNote` would then present the wrong
   map fidelity to the operator.

## Evidence

- `runtime-probed`: all probe rows above (starting state and temporary
  `WorkOrderState` fixtures; no repository files modified).
- `source-verified`: `work-orders.ts:935-958`, `work-orders.ts:1280-1365`,
  `work-orders.ts:1491-1562`, `scheduler/index.ts:1131-1146`,
  `invariants.ts:233-247`.
- `doc-verified`: `lat.md/scheduler.md` (`Coverage encoding and zone
  commits`), `lat.md/simulation.md`.

## Post-implementation resolution

`assertCoverageInvariants` now validates `cellM` (`1`, `5`, `10`) and
`maskDetail` against the `CoverageMaskDetail` union, closing the low finding
(canonical F6). Regression case in `tests/unit/engine/work-orders-zones.test.ts`.

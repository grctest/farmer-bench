# The coverage-run-cap-fallback farmer

Audit of FarmBench's coverage mask caps and permille fallback under the narrow
lens: **the logged permille fallback is triggered by the RLE run cap and cell
cap, not by raster resolution, and coverage invariants hold**.

Source: `prompts/extra-prompts/operations/12-coverage-run-cap-fallback-farmer.md`.
Re-derived from the current tree on 2026-12-29 with fixed-seed (`--seed 1`)
engine and public-tool probes.

## Overall verdict

**Needs fixes — partially working.** The cell-cap fallback and coverage
invariants are live, observable and deterministic, but two of the documented
guarantees fail:

1. **Run-cap fallback has no live producer.** The strip rasterizer produces at
   most 2 merged runs for a sequentially-filled zoned order, even with 600
   zones (`WORK_ORDER_MASK_RUN_CAP` = 512 is never reached). The fallback branch
   exists in `advanceWorkOrder` but cannot be exercised through the public tool
   surface.
2. **The fallback note is partly resolution-driven.** At `cellM: 10` a 40-acre
   order emits the `WORK_ORDER_MASK_FALLBACK_NOTE` ("mask cap exceeded;
   falling back to permille bands") on a mask-acres/quantization mismatch while
   `maskDetail` is still `'full'`. It is not a cap and no permille fallback
   happens, yet the note is indistinguishable from a real cap fallback.

The cell-cap boundary itself works: at 40 acres / `cellM: 1` (161,874 cells >
100,000) `coverageGridForOrder` returns `null`, `advanceWorkOrder` logs the
fallback note, sets `maskDetail: 'cell-cap'`, keeps progress acres-exact, and
`assertCoverageInvariants` holds after every advance and every zone commit.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | Traced in current `src/` with a live caller chain. |
| `runtime-probed` | Fixed-seed (`seed: '1'`) script executed; output saved in `probes/`. |
| `runtime-probed (partial)` | Probe ran but a sub-claim (full 365-day year) was not completed. |

## Stage reports

1. [01-orientation.md](01-orientation.md) — does the agent see the coverage-encoding and cell-addressing contracts before creating orders?
2. [02-order-creation.md](02-order-creation.md) — does a coverage work order initialize a bounded cell grid?
3. [03-rasterization.md](03-rasterization.md) — does the scheduler rasterize field operations into encoded coverage runs?
4. [04-run-cap-boundary.md](04-run-cap-boundary.md) — at `WORK_ORDER_MASK_RUN_CAP` merged runs, is the permille fallback note logged?
5. [05-cell-cap-boundary.md](05-cell-cap-boundary.md) — past `WORK_ORDER_MASK_CELL_CAP`, does the path silently return null?
6. [06-fallback-text.md](06-fallback-text.md) — does `WORK_ORDER_MASK_FALLBACK_NOTE` state the permille deterministically, independent of resolution?
7. [07-invariant-check.md](07-invariant-check.md) — does `assertCoverageInvariants` hold after each zone commit?
8. [08-evidence-settlement.md](08-evidence-settlement.md) — does a fixed-seed 365-day year show the cap-driven fallback and held invariants in sealed coverage state?

Findings: [findings-and-fixes.md](findings-and-fixes.md)
Static anchor + method record: [verification.md](verification.md)

## Probes

| Probe | What it shows |
|---|---|
| [probes/probe-01-caps-boundaries.seed1.ts](probes/probe-01-caps-boundaries.seed1.ts) / `.out` | cell-cap threshold, cellM 1/5/10 note comparison, 600-zone run-cap reachability |
| [probes/probe-02-dispatcher-cap-order.seed1.ts](probes/probe-02-dispatcher-cap-order.seed1.ts) / `.out` | public tool surface: create + activate + complete cell-capped order, notices, sealed state |
| [probes/probe-03-invariant-enforcement.seed1.ts](probes/probe-03-invariant-enforcement.seed1.ts) / `.out` | `assertCoverageInvariants` and `assertStateInvariants` reject overlap and >512 runs |
| [probes/probe-04-mid-order-observation.seed1.ts](probes/probe-04-mid-order-observation.seed1.ts) / `.out` | `coverageNote` while active, and its disappearance from observation at completion |

## Known limitation (not hidden)

The full 1,460-tick (365-day) year was not replayed in this container. With the
shared host under load, 50 `endPhase` ticks took 120–132 s (~2.4 s/tick), which
projects to roughly an hour for one year; a scripted-year run was started and
interrupted. The cap-order lifecycle, zone commits, notices and invariants were
verified to completion over multiple ticks and the sealed state retains the
coverage truth. The full-year economics are therefore **not re-probed** here.

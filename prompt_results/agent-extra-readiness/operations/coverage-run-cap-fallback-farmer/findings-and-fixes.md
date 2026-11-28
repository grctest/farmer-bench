# Findings and fixes

Severity-ranked. Every row cites a current-source `path:symbol` pair with its live-caller chain, or a `--seed 1` probe executed this run.

| Severity | Finding | Evidence (label) | Exact fix |
|---|---|---|---|
| Medium | `coverageGridForOrder` returns null silently for `cols > MAX_COVERAGE_COLS` or non-standard `cellM`; only the `cells > CAP` case is compensated by a caller note | `work-orders.ts#coverageGridForOrder:796,802-804` vs `#advanceWorkOrder:1031-1039` (source-verified) | Emit a note at every null site or return `{grid, reason}` |
| Low | Fallback visible only as free-text effect; no structured cap trigger/counts | `work-orders.ts#WORK_ORDER_MASK_FALLBACK_NOTE:768-769`, `scheduler/index.ts:954-966` (source-verified) | Add `capTrigger`, `runs`, `cells` to the effect data |
| Low | No agent-facing coverage-encoding readout (cellM/cells/runs/cap state) | `observe.ts#buildObservation`, `registry*` (no `coverageEncoding`) (source-verified) | Expose `coverageEncoding` in the order/status view |
| Low | No over-cap runtime probe was run this pass | `04/05-evidence` source-only (source-verified) | Add a `--seed 1` probe that submits a >512-run/>100k-cell order and reads the note |

## Now fixed / resolved vs. the prior audit
- **`assertCoverageInvariants` not called after each commit** — resolved at tick level: `invariants.ts:154-163` asserts every order's coverage on each `assertStateInvariants`, and `tick.ts#runTick:102-104` runs it every tick, including ticks containing zone commits. The stale Medium finding is removed; only a locality nicety remains.
- **Cell-cap null fully silent** — partially fixed: `advanceWorkOrder:1036-1037` now emits the fallback note when `cells > WORK_ORDER_MASK_CELL_CAP`; the Medium finding is narrowed to the `cols > cap`/non-standard-`cellM` nulls.
- **Run-cap fallback only in tests** — disproven: `scheduler/index.ts:954-966` wires the note sink into a live `WORK_ORDER_MASK_FALLBACK` effect.
- **Resolution-driven fallback suspicion** — disproven: the note text is fixed and permille-based (`work-orders.ts:768-769`).

## Evidence conventions
- **source-verified** = current `src/`/`lat.md/` read this run with a live-caller chain.
- **runtime-probed** = `--seed 1` probe executed this run (see `08-evidence-and-settlement.md`).
- **committed-artifact** = committed docs/constants read this run.

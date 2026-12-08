# Sorting-rasterization farmer audit

Narrow lens: deterministic work-order sorting, preemption, and the two bounded coverage-mask caps (512 encoded runs / 100,000 cells) are live, observable and correct through the public surface and a 365-day season.

- Prompt: `prompts/extra-prompts/operations/05-sorting-rasterization-farmer.md`
- Source: `src/farmbench/engine/scheduler/work-orders.ts`, `.../scheduler/index.ts`
- Design docs: `lat.md/scheduler.md`, `lat.md/spatial-internals.md`
- Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized; bash not used for this audit).

## Overall verdict: **Partially functional** -> **Partially functional** (unchanged)

### Enhancement pass
Re-verified every finding against current source: 6 confirmed, 0 corrected, 0 invalidated, 2 new (both Low). The original verdict stands; the two new findings are rasterization edge cases (overlapping zone column slices; a persisted polygon freezing later masks), not loop blockers. Counts: 6/0/0/2.

The core machinery is real and wired: `sortWorkOrders` is deterministic and dispatched from the live scheduler; `preemptForHigherPriority` is reached from `preemptQueuedOrder` and releases bindings; `rasterizeOrderCoverage` recomputes the mask from total progress; both caps are enforced in `advanceWorkOrder` with a caller-fed fallback note. The gaps are observability and boundary semantics, not a dead loop.

### Technical result
- Sorting, preemption, rasterization and cap enforcement: source-verified live paths.
- Mask-cap reason and `doneRuns`/`committedZones` are not exposed to the agent: Medium.
- `cellM = 1` crosses the cell cap for any field over ~24.7 acres, so the true 1 m mask path is unavailable on realistic fields: Medium.
- A non-standard `cellM` produces a silent permille fallback with no note: Medium.

### Economic result
This is not a profitability audit. The permille fast path keeps acres-exact progress on both paths, so a cap fallback does not by itself block a profitable year; it only degrades mask fidelity. No economic loss was measured.

## Stage index
1. [Orientation](stage-1-orientation.md)
2. [Sort](stage-2-sort.md)
3. [Preemption](stage-3-preemption.md)
4. [Rasterization](stage-4-rasterization.md)
5. [Run cap](stage-5-run-cap.md)
6. [Cell cap](stage-6-cell-cap.md)
7. [Invariants](stage-7-invariants.md)
8. [Evidence and settlement](stage-8-evidence-settlement.md)

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)

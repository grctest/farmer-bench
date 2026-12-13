# Sorting-rasterization farmer audit

Narrow lens: deterministic order sorting, preemption and the two coverage-mask caps (512 encoded runs, 100,000 cells) work as documented.

- Prompt: `prompts/extra-prompts/operations/05-sorting-rasterization-farmer.md`
- Declared setup for the persona walk: seed `1`, ruleset `realism_v1`, standard diversified opening, 365-day horizon; the persona enqueues orders at several priorities and coverage cell sizes, watches dispatch order and masks, and would drive the exported scheduler symbols from a `bun` probe with an `onNote` sink to capture fallback messages.
- Runtime: **not re-probed**. The batch rules forbid runtime probes, so this audit did NOT run the requested `bun` probe script; the persona walk is a source-level trace and every runtime result is marked unverified.
- Design docs read: `lat.md/scheduler.md#Scheduling loop`, `lat.md/scheduler.md#Coverage and zones`, `lat.md/scheduler.md#Coverage encoding and zone commits`, `lat.md/spatial-internals.md#Cell addressing and hashing`, `lat.md/simulation.md#Tick ordering`, `README.md`.

## Overall verdict: **Sorting and preemption hold; caps are live and noted; observability and the column cap are weak**

`sortWorkOrders` is deterministic (priority desc, then due, created tick, id) and has live callers in dispatch, resume, carry-over and queue selection. `preemptForHigherPriority` releases the preempted order's bindings through `queueWorkOrder` and marks it `stale`. `rasterizeOrderCoverage` recomputes a per-zone column mask on every advance, and both mask caps are enforced with the fallback note wired into the live effect stream. Gaps: `MAX_COVERAGE_COLS` is exported but never used (and the doc gives it the wrong value), `cellM = 1` hits the cell cap for orders over ~24.7 acres, and the fallback has no durable per-order record.

### Technical result

- `sortWorkOrders` deterministic + live callers: **verified**.
- `preemptForHigherPriority` pauses/stales/releases: **verified**.
- `rasterizeOrderCoverage` recomputes from total progress: **verified**.
- Run cap 512 -> note + permille bands: **verified**.
- Cell cap 100,000 -> `coverageGridForOrder` null + advance-path note: **verified**.
- `cellM = 1` alone never triggers fallback: **false above ~24.71 acres** (`FB-05-02`).
- `assertCoverageInvariants` sorted/non-overlapping: **verified** (plus cap checks).
- `MAX_COVERAGE_COLS` enforced: **no** (`FB-05-01`).
- Durable fallback observability: **no** (`FB-05-03`).

### Economic result

Not a profitability audit. The 1 m cap interaction is a spatial-fidelity limitation, not a measured cash loss.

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

Finding counts: Critical 0 · High 0 · Medium 0 · Low 3.

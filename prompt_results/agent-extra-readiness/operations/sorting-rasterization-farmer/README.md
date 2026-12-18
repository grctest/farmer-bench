# Sorting-rasterization farmer — agent-readiness audit

**Lens:** deterministic order sorting, preemption and the two coverage-mask caps work as
documented. **Persona:** an agent enqueuing work at several priorities and coverage `cellM`
values through the public tool surface on a fixed-seed season, watching the dispatch order and
the masks each advance produces.

**Verdict: READY-WITH-GAPS.** Sorting is a deterministic total order with live scheduler
callers; preemption pauses/releases the lower-priority holder; both caps switch progress to
permille bands with an `onNote` signal, and the durable `maskDetail`/`coverageNote` read lets an
agent tell a cap fallback from a resolution effect. Two medium gaps remain: (1) every live
`advanceWorkOrder` caller omits `coverageOptions`, so the real field geometry and polygon
rasterizer are never used and masks are built on a synthesized square; (2) at the exact
cell-cap boundary a synthesised grid can exceed the cap while the advance path's re-derived
cell count does not, so the cell-cap note is silently dropped (`maskDetail: 'unavailable'`).

## Evidence policy

- **source-verified** — read in the current checkout (`/workspace/farmer-bench`, audit date
  2026-12-18); citations give symbol plus the live-caller chain.
- **doc-asserted** — stated in the design docs listed below, not independently re-derived.
- **committed-artifact** — committed test/doc file inspected, **not executed**.
- **runtime-probed** — none. Per operator instruction no tests, test harnesses, CI checks or
  fixed-seed dispatcher probes were run; no live model/provider API was invoked. Runtime
  behavior was **not re-probed** — all findings rest on static file/symbol evidence.
- **historical** — prior report in this folder, treated only as a lead; see
  "Resolved since prior audit" in [findings-and-fixes.md](findings-and-fixes.md).

## Design-doc pass

Read first: root `README.md`, `lat.md/scheduler.md` (**Scheduling loop**, **Coverage and
zones**, **Coverage encoding and zone commits**), `lat.md/spatial-internals.md` (**Cell
addressing and hashing**, **Coverage masks**), plus `lat.md/simulation.md`,
`lat.md/state-model.md`, `lat.md/invariants.md`, `lat.md/public-api.md`, `lat.md/tools.md`,
`lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/architecture.md`,
`lat.md/core-primitives.md`, `lat.md/season-workflows.md`, `lat.md/cli-and-operations.md`,
`lat.md/runner-internals.md`, `lat.md/engine-support.md`. Per scope guardrails the farmer's
home life, succession, nutrient and market tech trees were not audited except where coverage
changes them. `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/` were not read.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_work_orders` returns raw coverage (runs, `cellM`, `maskDetail`); observation publishes `coverageNote` + fairness. |
| 2 | Sort | [02-sort.md](02-sort.md) | Priority-desc, due/created/id tie-break, enterprise round-robin; 40-tick starvation path is live. |
| 3 | Preemption | [03-preemption.md](03-preemption.md) | Lower-priority active holder is queued, stale and released; no agent-visible effect. |
| 4 | Rasterization | [04-rasterization.md](04-rasterization.md) | Mask recomputed from total progress; geometry synthesised, polygon path dead. |
| 5 | Run cap | [05-run-cap.md](05-run-cap.md) | >512 runs emits `onNote` + permille bands; live effect sink confirmed, real-mask test absent. |
| 6 | Cell cap | [06-cell-cap.md](06-cell-cap.md) | Grid `null` above 100000 cells; boundary band drops the cell-count note. |
| 7 | Invariants | [07-invariants.md](07-invariants.md) | Sorted, non-overlapping, bounded runs enforced on both paths; O(n²) overlap scan. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Guarantees are live in state and readable; no runtime re-probe, no real >512-run test. |

Severity-ranked findings and exact file/symbol fixes: [findings-and-fixes.md](findings-and-fixes.md).

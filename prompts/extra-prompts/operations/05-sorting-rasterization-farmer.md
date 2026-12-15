# Prompt: The sorting-rasterization farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: deterministic order sorting, preemption and the two coverage-mask caps work as documented**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/scheduler.md#Scheduling loop` — how orders are sorted, preempted and dispatched each pass.
- `lat.md/scheduler.md#Coverage and zones` — how coverage masks encode worked area and per-zone progress.
- `lat.md/spatial-internals.md#Cell addressing and hashing` — the canonical cell grid that mask rasterization is built on.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what deterministic sorting plus the two bounded coverage-mask caps are supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Enqueue work orders at several priorities and coverage cell sizes, watch the dispatch order and the masks each advance produces, and drive the exported scheduler symbols from a small `bun` probe script with an `onNote` sink to capture fallback messages. Vary `cellM` and worked area independently so a cap-driven fallback can be told apart from a resolution effect. The audit is not about whether the farm is broadly profitable; it is about whether sorting, preemption and the two mask caps are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see queued orders, priorities, coverage `cellM` and per-zone progress before a scheduling pass?
2. **Sort** — drive `sortWorkOrders` on equal- and mixed-priority queues; is the order deterministic (tie-break by due day, then created tick, then id) and priority-descending across enterprises?
3. **Preemption** — drive `preemptForHigherPriority` against a lower-priority active order on the same machine; is it paused, marked stale and the machine released?
4. **Rasterization** — drive `rasterizeOrderCoverage` at `cellM` 1/5/10; does the mask cover exactly the worked prefix and recompute rather than append on each advance?
5. **Run cap** — push encoded runs past `WORK_ORDER_MASK_RUN_CAP` (512); does `onNote` receive `WORK_ORDER_MASK_FALLBACK_NOTE` and progress fall back to permille bands?
6. **Cell cap** — push total cells past `WORK_ORDER_MASK_CELL_CAP` (100000); does `coverageGridForOrder` return `null` silently while the advance path logs a cell-count fallback note?
7. **Invariants** — after each advance, does `assertCoverageInvariants` accept sorted, non-overlapping runs and reject overlaps or out-of-range coordinates?
8. **Evidence and settlement** — does the probe show sorting, preemption and both caps producing the documented behavior in real work-order state, or are the guarantees cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the logged permille fallback is driven by the 512-run / 100000-cell caps, not by raster resolution, while the cell-cap grid helper returns `null` silently. Specifically verify:

- `src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders` — find its live callers in the scheduler pass; confirm deterministic tie-breaking and priority/enterprise interleaving.
- `src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority` — confirm lower-priority active orders pause and release the machine without breaking scheduler invariants.
- `src/farmbench/engine/scheduler/work-orders.ts#rasterizeOrderCoverage` — confirm the mask is a deterministic function of total progress and that committed cells are not double-counted.
- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_RUN_CAP`, `#WORK_ORDER_MASK_FALLBACK_NOTE` — confirm that crossing 512 encoded runs emits the note and switches to permille bands while acres-exact progress math is unchanged.
- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_CELL_CAP` — confirm the 100000-cell boundary is where `coverageGridForOrder` returns `null` and the advance path logs a cell-count reason; verify where the `cellM = 1` cell-cap boundary falls (100000 cells is about 24.7 acres).
- `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` — confirm it enforces lexicographic sorted, non-overlapping runs on both the permille and cell-mask paths.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Which work-order status/read exposes `WorkOrderState.coverage.doneRuns` and the `WORK_ORDER_MASK_FALLBACK_NOTE` note so the agent can see that a cap — not `cellM` — forced permille bands; if no surface does, record that as an observability finding.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient or market tech trees except where sorting or coverage directly changes them. The lens is whether deterministic sorting, preemption and the two coverage-mask caps are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/operations/sorting-rasterization-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.

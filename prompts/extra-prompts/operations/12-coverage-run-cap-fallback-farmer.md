# Prompt: The coverage-run-cap-fallback farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: the logged permille fallback is triggered by the RLE run cap and cell cap, not by raster resolution, and coverage invariants hold**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/scheduler.md#Coverage encoding and zone commits` — how coverages are RLE-encoded and committed per zone.
- `lat.md/spatial-internals.md#Cell addressing and hashing` — how cells are addressed, bounded and hashed.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what resolution-independent permille fallback and coverage invariants are supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent creates large coverage work orders, pushes rasterization past the RLE run cap and past the cell cap, reads the fallback note, and checks coverage invariants after each commit. It varies raster resolution to confirm the permille fallback is cap-driven rather than resolution-driven. The audit is not about whether the farm is broadly profitable; it is about whether the cap-triggered fallback and its invariants are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see the coverage-encoding and cell-addressing contracts before creating orders?
2. **Order creation** — does a coverage work order initialize a bounded cell grid?
3. **Rasterization** — does the scheduler rasterize field operations into encoded coverage runs?
4. **Run-cap boundary** — at `WORK_ORDER_MASK_RUN_CAP` merged runs, is the permille fallback note logged?
5. **Cell-cap boundary** — past `WORK_ORDER_MASK_CELL_CAP`, does the path silently return null?
6. **Fallback text** — does `WORK_ORDER_MASK_FALLBACK_NOTE` state the permille deterministically, independent of resolution?
7. **Invariant check** — does `assertCoverageInvariants` hold after each zone commit?
8. **Evidence and settlement** — does a fixed-seed 365-day year show the cap-driven fallback and held invariants in sealed coverage state, or is it cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the cell cap silently returns null while the run cap logs a permille fallback note, so the two caps are easily conflated and the fallback can look resolution-driven. Specifically verify:

- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_RUN_CAP` — find its live caller chain; does exceeding it log the fallback?
- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_CELL_CAP` — does exceeding it return null silently, without a note?
- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_FALLBACK_NOTE` — is the note text resolution-independent and permille-based?
- `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` — is it called after every commit and does it actually hold?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `WORK_ORDER_MASK_FALLBACK_NOTE` in the order/status view — can the agent see that a fallback was run-cap-driven, and does the silent cell-cap null ever surface to it?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient, market or unrelated spatial tech trees except where the coverage mask contract directly changes them. The lens is whether the cap-driven permille fallback and coverage invariants are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/operations/coverage-run-cap-fallback-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.

# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable, correct evidence that binding holds, or is it cosmetic?

## Intended contract (docs)

`lat.md/simulation.md#Determinism:19-23` promises seed-addressed, bit-identical replays; `lat.md/runner-scripts.md#Scripted farm driver:9-11` and `README.md:5` describe the 365-day reference run; `lat.md/validity-evidence.md#Baselines:11` calls the reference "reproducibility evidence, not a profitability guarantee"; `lat.md/scoring.md#NAV and outcomes:9-11` defines terminal NAV. This lens only asks whether binding evidence survives the year.

## What works

- The public CLI completed a fixed-seed year: `bun run farmbench run --seed 1` → 1460 steps, `navCents: 19359296`, terminal hash `8a648f99…` (README probe table). `bun run farmbench smoke --seed 1` also passed (exit 0).
- A dispatcher-driven year with binding activity (`probes/probe-year.ts`) ran to `yearIndex:1, day:2, ticks:1464` with 2 work orders, both `complete`, `queuedOrdersRemaining:[]`, and both fields cropped. The queue drained; binding held across the season.
- Settlement evidence is observable: `probes/out-settlement.json` records promotion (`firstPromotion.status:'active'`), final statuses (`complete`/`complete`), field crops, and seed spend of 0 during settlement. Queue depth is visible through `get_action_capacity` and `buildObservation` throughout (Stages 1/6).

## What is broken or missing for an AI agent

- The observable evidence shows **binding works but is charged early**: the season is deterministic and the queue settles, yet the seed cost for a queued order was booked at creation with no refund path (F1/F6). A year's evidence therefore cannot distinguish "bound at creation" from "charged before binding" without replaying the exact tool-call sequence — the committed state alone looks fine.
- **Round-limit phase closure can silently mutate a queued order's binding within a tool call** (F4), so a transcript that records `workOrderStatus:'queued'` does not match the committed state at that tick. An agent or auditor replaying the transcript sees a queue that the state_hash says is already active — a cosmetic/observability contradiction in the evidence stream.
- The no-op `farmbench run --seed 1` year does not exercise binding at all (it is the `noop_loop` driver); only the dispatcher-driven probe produces binding evidence, so there is no first-class CLI command that reports seed-at-creation-vs-activation for a season.

## Fix

1. After F1/F4 are fixed, add a compact end-of-year binding report (created vs queued vs promoted orders, seed charged at creation vs at binding) to `buildObservation` or the run result so the evidence is first-class.
2. Make the transcript's `workOrderStatus` reflect post-tick state so replay evidence matches `stateHash`.
3. Provide a `farmbench run --driver <binding-probe>` style deterministic driver that exercises queue/promotion, so season evidence is reproducible without a bespoke script.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:1868-1876,1981`; `src/farmbench/runner/dispatcher.ts#invokeTool:811-822`, `#closePhaseAtRoundLimit:643-702`; `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:981-988`; `--seed 1` probes `out-year.json`, `out-settlement.json`, `out-round-limit.json`, plus `bun run farmbench run --seed 1` / `bun run farmbench smoke --seed 1`.

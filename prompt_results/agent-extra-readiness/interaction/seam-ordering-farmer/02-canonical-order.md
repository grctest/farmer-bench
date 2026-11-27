# Stage 2 — Canonical order

## Question

Does `CANONICAL_SYSTEM_ORDER` place the producer (agronomy) before the consumer (scheduler)?

## Intended contract (docs)

`lat.md/simulation.md#Tick ordering:15-17` calls the tick a single choke point that "runs every phase tick in canonical order", listing "clock through climate, **scheduler, agronomy**, livestock, markets, finance". `lat.md/architecture.md#Rulesets and comparability:21-25` requires a fixed system order so no-op, provider and shock runs are comparable. `lat.md/design-decisions.md#Comparability contracts:13-17` and `#Hash order:25-29` freeze that order as part of run identity. The audit's stated guarantee — same-tick producers before consumers — is **not** written in any of these docs; the docs instead publish the reverse adjacency.

## What works

- The order is a single frozen constant: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:18-35` is exported and indexed into `SYSTEM_INDEX` (`:53-55`).
- `src/farmbench/engine/systems.ts#standardSystemNames:124-141` and `#createStandardSystems:145-199` assemble the same names in the same sequence, so set-completeness and order are centrally defined.

## What is broken or missing for an AI agent

- **`--seed 1` probe result:** `canonicalSchedulerIndex: 3`, `canonicalAgronomyIndex: 4`; `standardNames: ['climate','scheduler','agronomy','aquaculture','machinery','labor','markets','finance']`; `assembled` identical; `schedulerBeforeAgronomy: true`. The consumer is unconditionally one slot ahead of the producer on every phase.
- **Corrected order cannot be applied by a caller.** Reversing the two systems and calling `runTick` throws `tick systems must follow canonical order; scheduler is out of order` (`tick.ts#validateSystemOrder:122-140`, index check at `:133-137`). The fix must change the constant, not just the assembly.
- `src/farmbench/engine/tick.ts#assertSameSystemSet:105-119` compares by membership only ("same names, no subsets"); it would accept either order, so the order guard is a separate private function and there is no exported assertion a test can call to state the producer-before-consumer invariant directly.
- Docs contradict the lens: `lat.md/simulation.md#Tick ordering:17` advertises `scheduler, agronomy`, so an agent reading the docs would conclude the scheduler is intentionally first.

## Fix

1. In `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:22-23`, move `'agronomy'` before `'scheduler'`; update the sibling comment at `:5-6`.
2. In `src/farmbench/engine/systems.ts#standardSystemNames:130-131`, swap the two names; in `#createStandardSystems:153-168`, push `createAgronomySystem` before `createSchedulerSystem`.
3. Add an exported `assertProducerBeforeConsumer(order)` helper in `tick.ts` (or a unit test using `CANONICAL_SYSTEM_ORDER.indexOf`) so the dependency is checked independently of `runTick`'s generic monotonic validation.
4. Correct `lat.md/simulation.md#Tick ordering:17` to state agronomy-before-scheduler and explain the trafficability dependency; note the comparability impact required by `lat.md/testing.md#Golden runs:19-23`.

## Evidence citations

`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:18-35`, `#SYSTEM_INDEX:53-55`, `#validateSystemOrder:122-140`, `#assertSameSystemSet:105-119`; `src/farmbench/engine/systems.ts#standardSystemNames:124-141`, `#createStandardSystems:145-199`; probe `probe-seam.ts.out.order` and `.fixedOrderRejectedByValidator`; `lat.md/simulation.md#Tick ordering:13-17`.

# Stage 7 — Reorder probe

## Question

Swap the pass order: does payroll or scoring change incorrectly?

## Intended contract (docs)

`lat.md/finance-night.md#Night finance internals`: "Order is hash order: reordering changes run identity, so the pipeline is deliberately explicit." `lat.md/design-decisions.md#Hash order` and `lat.md/simulation.md#Tick ordering`: one canonical system order; divergent sets/orders fail loudly. `lat.md/scheduler.md#Standing night automations` and `#Capital automation` place the Night automations relative to the scheduler pass.

## What works

- Order is enforced in code, not just documented. `src/farmbench/engine/tick.ts#runTick:79-82` calls `validateSystemOrder:122-141`; swapping `labor` and `finance` in `createStandardSystems()` output makes `runTick` throw `tick systems must follow canonical order; markets is out of order` (P3). Removing finance throws `tick systems must match the expected set exactly; missing [finance], extra []` via `assertSameSystemSet:105-119`.
- The two-level order is consistent: system level `labor(9) < finance(13)` in `CANONICAL_SYSTEM_ORDER:18-35`; sub-pass level `advanceDelegationNight(543) < advanceWorkerPerformanceNight(545) < settleWorkerPay(771)` in `src/farmbench/engine/labor-system.ts`. Finance's 24 subsystem calls are a fixed literal sequence at `src/farmbench/engine/finance-system.ts:98-123`.
- Golden identity guards the result: `src/farmbench/engine/facade.ts#stateHash` and the no-op golden fixtures (`lat.md/testing.md#Golden runs`) mean any silent reorder inside the composer would change hashes and fail the golden suite. The `--seed 1` CLI no-op year reproduces `finalHash 8a648f99…`.
- There is **no public tool to reorder passes**, so an agent cannot corrupt the order through tool calls; the only `…order…` tool is `reorder_work_order` for the work queue (P1).

## What is broken or missing for an AI agent

- **The reorder probe cannot be executed through the public tool surface.** P1 lists no `get_night_pass_order` / `set_pass_order` tool and P7 finds no pass-order observation field. The enforcement lives in `runTick`, which only an engine/CLI caller reaches — an agent playing through tools cannot even attempt the reorder the prompt asks it to try, so "does payroll or scoring change?" is unanswerable from its perspective.
- **Enforcement is set-and-order based, not dependency based.** `validateSystemOrder` only checks monotonically increasing canonical indices; it does not verify that finance actually consumed the reviewed labour result. As stages 5–6 show, finance settles identically whether the critical task passed review or failed. A reorder of the *sub-passes inside* `runNightDomainPasses` is not guarded by `validateSystemOrder` at all — it is a plain statement sequence with no assertion.
- **`validateSystemOrder`'s error can name the wrong system.** P3's swap of labor/finance reports `markets is out of order` (the first later index that regresses), not `labor/finance swapped`, which makes diagnosis harder for a caller assembling custom systems.

## Fix

1. Expose a read-only `get_night_pass_order` tool (stage 1 Fix 1) so the agent can observe and attempt/verify the ordering through its own surface.
2. Add an explicit guard/assertion around the intra-labour pass sequence (e.g. a small ordered-pass runner in `labor-system.ts#runNightDomainPasses` with named steps) and a dependency check that finance settlement reads the failed-reviewed count, so "order" is a real contract rather than statement order.
3. Improve `validateSystemOrder:133-136` to report the actual inversion pair (`${previousName} precedes ${system.name}`) rather than just the later offender.

## Evidence citations

`--seed 1` probes P1, P3 (README table); `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:18-35`, `#runTick:72-98`, `#assertSameSystemSet:105-119`, `#validateSystemOrder:122-141`; `src/farmbench/engine/systems.ts#createStandardSystems:145-200`, `#standardSystemNames:124-142`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses:537-559`; `src/farmbench/engine/finance-system.ts#createFinanceSystem:98-123`; `lat.md/testing.md#Golden runs`.

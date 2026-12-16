# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: maintenance-shop probes named
in the prompt family; runtime-probed: none.

## What works

- Fixed-seed dispatcher probes are the established pattern for this family
  (`createRun({seed:'1'})` -> `createSession` -> `invokeTool`, as in the
  maintenance-shop probes), and the machinery system is deterministic: every
  roll is addressed on the `machinery` stream by year/day/phase/machine id
  (machinery-system.ts:460-484).
- A probe can observe condition, `outOfService`, `readyTick`, capacity slots,
  paused orders and ledger postings after each phase, so the whole chain
  (wear -> grounding -> slot loss -> repair -> slot return) is checkable.
- The golden canary and reference year would catch a state-hash drift from a
  machinery change (committed-artifact).

## What is broken or missing

- No committed artifact asserts the wear-to-capacity chain (condition falls ->
  slots fall -> repair restores). The existing probes cover the shop flow, not
  the capacity consequence.
- Breakdown is stochastic; a probe must fix the seed and may need many phases
  before a unit breaks, so the test should force a low-condition machine rather
  than rely on chance.

## Fix

- Add a fixed-seed probe with a machine set to low condition: assert
  `capacity.machines` drops when it grounds, that a paused order's reason names
  the machine, and that a paid repair restores the slot and resumes exactly the
  recorded paused ids.

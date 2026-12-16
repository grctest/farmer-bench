# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: lat.md; runtime-probed: none.

## What works

- A fixed-seed probe can observe all three properties from persisted state: `domains`/`capabilities` before and after (observe.ts:4366-4367), the system-name list (`systems`, observe.ts:4368), and the plan series (`get_farm_plan_status`, farm-plan.ts:100-120) with `supersedes` links.
- Purchases settle through the ledger, so post-pivot cash and inventory are real, and the invariant hub gates the Night commit.

## What is broken or missing

- There is no committed artifact that records a pivot sequence, and no test asserts "domains grew, system set unchanged, plan re-baselined". The claim is reconstructable from state but not evidenced.
- The `land` pivot has no domain row, so the persona's fourth pivot cannot be shown as domain growth at all.

## Fix

- Add a scripted driver (fixed seed) that performs the four purchases, amends the plan, and asserts the three properties; publish its result beside the reference year rather than as a manual run.

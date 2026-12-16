# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: lat.md; runtime-probed: none.

## What works

- A fixed-seed dispatcher probe can observe each domain's activation through
  `Observation.domains`, its capability row, its opportunities and its Night
  effects in state, all from public tools.
- Night effects settle in canonical state and are covered by the hub at Night
  close, so an activated domain that breaks an invariant fails the tick rather
  than a later read.
- The automation status tool reports per-asset execution outcomes
  (`no_enabled_rule`, `power_unavailable`, `no_execution_seam`) which are the
  agent-visible evidence for automation coverage.

## What is broken or missing

- No committed probe asserts per-domain coverage (validator + opportunity +
  night effect). The claim is checkable but not checked; the reference year does
  not activate all eight domains.
- No artifact records which domains were active in a run's manifest.

## Fix

- Add a scripted driver that activates all eight real domains on a fixed seed and publishes a coverage table (domain, validator invoked, opportunity id, night effect id). Fail if any row is empty without a documented exemption.

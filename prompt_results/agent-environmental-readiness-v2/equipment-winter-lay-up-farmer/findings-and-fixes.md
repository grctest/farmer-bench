# Findings and fixes — equipment winter lay-up

Verdict **READY-WITH-GAPS**: lay-up is real state with a real fee and real protection, but the
agent's request path is dead and the economics are unproven.

## F1 [High] Night lay-up ignores `layUpRequested` (hard-coded automatic)

- **Where:** `src/farmbench/engine/machinery-system.ts:2423-2425`
  (`function applyMachineLayUp(...) { const automatic = true; ... }`).
- **Why:** every idle machine is laid up on every freezing night at 8,500c each; the
  `NOT_REQUESTED` branch is unreachable dead code, and the agent's `lay_up_machine` request is
  not the trigger. Cash can be spent without the agent deciding it.
- **Fix:** make `automatic` a run-config flag (default false) and honour `layUpRequested`
  (the existing branch already implements the notice).
- **Evidence:** source-verified.

## F2 [High] No paired lay-up profitability lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Why:** the 8,500c fee versus avoided cold loss is not measured; the prompt notes a 1-day
  condition proxy.
- **Fix:** add `machine_laid_up`/`machine_exposed` multi-day winter lenses with NAV metric and
  regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F3 [Medium] Lay-up protection lapses but `laidUp` persists

- **Where:** `src/farmbench/engine/machinery-system.ts#layUpProtectionActive` (year-scoped)
  versus the `laidUp` flag cleared only by `draw_machine_from_layup`.
- **Why:** in the next year the machine reads as stored but is unprotected, and it occupies shed space.
- **Fix:** re-stamp `layUpThroughYearIndex` on lay-up and clear/notify at spring.
- **Evidence:** source-verified.

## F4 [Medium] Flat fee, no fogging, no avoided-loss readout

- **Where:** `MACHINE_LAY_UP_COST_CENTS` in `src/farmbench/engine/machinery-system.ts:2337`.
- **Why:** the fee is independent of machine value and the "fogging" described by the lens is not modelled.
- **Fix:** scale by full-condition value, add a fog step, and report `avoidedColdLossCents`.
- **Evidence:** source-verified.

## F5 [Medium] Six-night cold-loss cap (committed-artifact)

- **Where:** `src/farmbench/engine/machinery.ts#coldSoakConditionLoss` accumulation.
- **Why:** the prompt states a six-night cap; after it, neglect is free.
- **Fix:** use a cumulative exposure budget rather than a fixed night cap.
- **Evidence:** committed-artifact for the cap; source-verified that exposure is capped by logic in the helper.

## F6 [Low] No pre-freeze lay-up deadline signal

- **Where:** observation season slice / `machinery-system.ts` freezing gate.
- **Fix:** emit a named-deadline alert within the 60-day horizon.

## Verified working

- **source-verified** `lay_up_machine` posts a balanced 8,500c entry and stores the machine.
- **source-verified** `layUpProtectionActive` exempts stored machines from cold soak.
- **source-verified** `MACHINE_LAY_UP_NOTICE` accompanies a real state mutation.

# Stage 7: Mitigation payoff

**Auditor question.** Under --seed 1, compare a stony uncaught-rock year with a clean year; cash must differ.

## Design claim

The agent should be able to engage a rock trap and avoid the bill; otherwise mitigation is unavailable.

## Source-verified evidence

`crop-completion.ts:1899-1902` reads `effectData.rockTrapEngaged`, the `rockTrapEngaged` argument or `harvestMachine.rockTrap.engaged`. A `src/`-wide search finds `rockTrap` only in `engine/state/land-state.ts:82`, invariants and this read — **no public tool or work-order writer sets it**. The only reachable mitigation is choosing a low-stone field, which is observable (`observe-views.ts:1692-1702`).

## Runtime / artifact evidence

Pure-helper probe shows the trap would zero the bill, but the trap cannot be set through the dispatcher; no seed-1 counterfactual was executed for this lens.

## Verdict

**PARTIAL — clean-vs-stony field choice is reachable, but the named trap mitigation is a dead lever.**

## Fix

Add a `configure_machine`/work-order `rockTrapEngaged` argument that persists to `machine.rockTrap`, expose it in observation, and add a seeded trap-on/trap-off cash counterfactual.


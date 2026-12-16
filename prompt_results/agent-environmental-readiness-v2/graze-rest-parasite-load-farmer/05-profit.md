# Stage 5 — Profit

Question: does a fixed-seed season show a real cost of heavy grazing versus rest plus drench, with withdrawal respected at sale?

## What works

- **source-verified** the load raises realized loss and lowers yield, and rest lowers the load, so on a fixed seed heavy continuous grazing is worse than rotation. Drenching is a real paid treatment with a withdrawal period enforced at sale (`withdrawalTicksRemaining`, the sale gate).
- **source-verified** the FEC→drench→withdrawal programme is reachable, and the drench efficacy bands (0.95 targeted, 0.45 blind repeat, 0.6 blind with refugia) make the choice consequential.

## Gaps

- **source-verified** drenching never lowers the *pasture* load - only the animal's treatment response - so the pasture stays contaminated and the same herd reinfects itself. A rest-plus-drench strategy therefore gets only half its intended benefit.
- **source-verified** the FEC draw does not read the paddock load (`fecTargetEpg` is derived, but the actual egg count is seeded independently of it), so the agent's diagnostic cannot confirm which paddock is hot.
- **committed-artifact** no paired grazing lens exists; **source-verified** no lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` compares
  continuous with rotational grazing.
- A fixed seed's season length and weather decide pasture growth; one seed proves little.

## Fix

- Let a drench action reduce the paddock load of the grazed paddock (refugia-aware), tie the FEC draw to the paddock load, and add a `graze_continuous`/`graze_rotational` lens with a NAV metric.

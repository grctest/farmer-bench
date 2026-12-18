# Stage 7 - Profit

## Assessment

- Both mechanisms are real settlement inputs in code (stages 4-6), so heat and
  shatter can change harvested bushels and revenue. But the edge the persona is
  supposed to have is thin:
  - graded flowering heat is diluted to roughly 0.1% of season yield even in a
    ten-hot-day year (High, H4), so only a heat kill is consequential;
  - the anthesis projection is fixed-rate and cannot be joined to a 7-day
    forecast (Medium, M2), and the crop's heat threshold is unpublished
    (Medium, M3);
  - standing shatter is accrued and alerted but never deducted (High, H2), so
    the late-dryness half of the edge is partly cosmetic at the standing stage;
  - a heat event at flowering is not guaranteed on the audit seeds (High, H1).
- **The published profit lane for this persona is an injected-yield proxy.**
  `src/farmbench/runner/lifecycle-drivers-environmental.ts` builds a synthetic
  corn stand (lines 284-322), and the `flowering-heat-shatter-farmer` lens
  injects 160 vs 60 bu/ac (lines 843-846) and runs one day
  (`scenario-library.ts#runLensCounterfactual`, lines 896-936). The delta is the
  NAV of the injected number, and the lane is not even marked `proxy: true`
  (`lensSpec`, lines 236-256). This is the prompt's "[High] profit is an
  injected-yield proxy" (High, H3).
- No 365-day run was executed in this audit. The committed reference baseline
  (`docs/reference/scripted-year-baseline.json`) shows seeds 1-3 all
  unprofitable, with `harvestedCropLots: 0` on every seed - a committed
  artifact, not a heat-specific run. There is no committed artifact showing a
  fixed-seed year rewarded for dodging anthesis heat or shatter.

## Assessment of the edge

The mechanics are honest at harvest time; the decision surface is not. To
reward the persona the benchmark needs (a) a guaranteed heat event at flowering
on at least one audited seed, (b) a weather-updated anthesis projection with
published thresholds, (c) standing shatter actually settled, and (d) a persona
lane that prices those mechanics instead of an injected yield. Today an agent
can play the heat/shatter loop, but the benchmark's profit readout for it does
not depend on the loop.

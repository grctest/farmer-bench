# Stage 5 - Stale lime ceiling drag

## What works (source-verified)

- `src/farmbench/engine/soil-grading.ts#limeStaleStatus` derives staleness from
  the persisted lime application (year/day or absolute-day override) and clears
  on a fresh soil test inside the window; `#LIME_STALE_SEASONS` is 3 and
  `#LIME_STALE_DAYS` 1,095.
- Because a 365-day run cannot mature a three-season rule, the default window
  is `#LIME_STALE_DAYS_WITHIN_HORIZON` (round(1.5 x 365) = 548); an explicit
  three-season request is honoured and reported with `paybackBeyondHorizon`.
- `#limeStalenessYieldFactor` takes 3% off and is folded into
  `#soilGradingQualityFactor` at harvest (the prompt's resolved H-1), and
  `#soilGradingQualityFactor` also applies the class, compaction and stone
  factors.
- The lime card and `recommend_lime` expose the decision, and lime work orders
  apply pH through `src/farmbench/engine/soil.ts#applyLime`.

## Gaps for an agent

- The within-horizon 548-day window is a compromise: an agent that reads "stale
  after three seasons" in documentation may see the drag fire earlier. The
  readout carries `paybackBeyondHorizon` but not a plain "within-horizon
  policy" label (Low).
- Staleness drags the harvest quality factor, but the observation does not
  separate the 3% lime share from the other grading components, so the agent
  cannot see the specific loss (Low).

## Verdict

**Exposed, reachable and functional**: stale lime really drags yield.

# Stage 7 — Profit

Question: does a fixed-seed year reward mitigation and punish neglect?

## What works

- **source-verified** both sides are priced: response actions cost 2,500-3,500c each, an overdue flood incident posts 22,000c per deadline (times the uncontained share and compound factor), and flood exposure writes down machine/structure/asset resale. On a fixed seed the difference between responding and ignoring is real whenever exposure runs.
- **source-verified** a dedicated `flood_response` lifecycle driver exists (`src/farmbench/runner/lifecycle-drivers.ts` ~L248-253) with scenario `flood-response-year` (`src/farmbench/runner/scenario-library.ts` ~L206-213), and a `flood-machinery-emergency-farmer` counterfactual lens exists (`src/farmbench/runner/lifecycle-drivers-environmental.ts` ~L1042-1048).

## Gaps

- `flood_response` does not respond: its only state change is `shockFrequencyMultiplier: 2` (~L859-862), and no runner code calls `respond_to_incident` or `protect_flood_assets` (grep of `src/farmbench/runner`). It cannot demonstrate mitigation.
- The `flood-machinery-emergency-farmer` lens is a `machineLens` condition patch (`SOUND` vs `WORN`, ~L545-559), with no armed flood, no tool steps and the default one-day horizon. It would pass with the whole flood mechanic deleted.
- Flood is probabilistic (1-in-12.5), so a fixed seed may never flood; combined with the Night gate (stage 5), asset exposure happens in ~2% of seasons, so the reward signal is untestable in an ordinary year.
- Because protection is permanent-until-consumed and free during a flood, mitigation is underpriced, so "reward mitigation" is not a calibrated claim.

## Fix

- Add a paired `flood_respond`/`flood_ignore` lens that arms a flood event, runs both arms over a multi-night horizon through the real tools, and reports NAV, action costs, exposure write-downs and posted losses.
- Make the `flood_response` driver call `protect_flood_assets`/`respond_to_incident` on the staged flood, or rename and describe it as an exposure probe.
- Fix the Night exposure gate first; otherwise no profit comparison can see the damage.

# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward mitigation and punish neglect?

## Design intent

`lat.md/environmental-systems.md#Environmental readiness integration` promises careful-vs-neglect evidence on a fixed seed; `lat.md/season-workflows.md` fixes 365 days.

## What works (source-verified)

- Mitigation has a real payoff path: response costs 3,500–3,000 cents, containment prevents the open-incident condition for `applyFloodAssetExposure` (`events.ts:624-645`), and unprotected assets lose up to 15% condition with NAV write-down (`infrastructure-assets.ts:104,1142-1214`; `scoring.ts:285-347`).

## What is broken / missing for an AI agent

- **High:** the lens id `flood-machinery-emergency-farmer` (`lifecycle-drivers-environmental.ts:954-960`) is `machineLens(...)` patching `SOUND`/`WORN` condition/resale. It never opens a flood, calls `respond_to_incident`, advances a night, or applies `applyFloodAssetExposure`. `scenario-library.ts#runLensCounterfactual` (`:788`) defaults `days = 1`; `runAllLensCounterfactuals` (`:830-838`) uses the default. No 365-day mitigation-profit evidence exists.
- The one-shot `advanceIncidentsNight` loss (stage 5) and single-night protection window (stage 6) mean even a proper driver would show a small, short-lived penalty - and a careful agent cannot renew playbook protection.
- `coldStore` is a dead seam (stage 1), so the lens's cold-store half has no measurable effect at all.

## How to fix

- Add a 365-day `flood_response` driver: trigger a flood on a fixed seed, respond in the careful arm, neglect in control, and compare response cash, asset condition, NAV and `lossPosted`.
- Fix incident loss cadence and protection duration first (stages 5–6), and give cold stores a priced damage/protection path.

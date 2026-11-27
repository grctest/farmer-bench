# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year reward mitigation and punish neglect, or are floods notice-only?

## What works

- Floods are no longer notice-only: they auto-open incidents, damage exposed assets, and post cash/ledger losses. A `flood_response` driver exists (`src/farmbench/runner/lifecycle-drivers.ts:228-233,708-712,813-829`) and a `flood-response-year` scenario is published (`scenario-library.ts:201-206,452`).
- The scenario note explicitly says it "exercise[s] flood incident auto-opening and per-night asset exposure", so the hazard is regression-covered at the driver level.
- NAV is dual-basis and reconciled (`lat.md/scoring.md#NAV and outcomes`), so asset condition losses are scored.

## What is broken / missing for an agent

- The `flood_response` driver only sets `shockFrequencyMultiplier: 2` and runs the scripted farm year; it does **not** execute `respond_to_incident` actions, and there is no neglect-vs-mitigation NAV counterfactual band. No published evidence shows a mitigation-aware agent beating a neglectful one (F-48-03).
- Reference profit on seed 1 is negative (−470,673 cents in `docs/reference/scripted-year-baseline.json`), so even a perfect response cannot be shown to make that fixed-seed year profitable; `reference:check` verifies published flags bidirectionally rather than enforcing a blanket floor.
- Because flood trigger is a catalog roll rather than a weather accumulation, the driver's "flood-exposed" label does not guarantee a flood occurs on the published seed.

## How to fix

Extend the `flood_response` driver with two arms: open + full response vs open + neglect, both with a forced flood event on seed 1; assert `mitigatedNav > neglectedNav` by at least the sum of avoided asset write-downs plus avoided loss, and publish the band in the reference artifact. Wire `CALIBRATED_EXTREMES.major_flood` so the driver's flood is weather-consistent.

**Docs:** `lat.md/runner-scripts#Scripted farm driver`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/agent-readiness.md#Environmental-effect prompts`.

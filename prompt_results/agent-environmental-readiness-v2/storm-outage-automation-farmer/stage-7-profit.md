# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward continuity and punish unhandled outages?

## Design intent

`README.md` defines the published fixed-seed reference; `lat.md/scoring.md` defines NAV as the single source of truth; the prompt asks whether storms are cosmetic.

## What works

- Outages have real cash consequences: fuel is posted to `utilities`/`cash` (`power-system.ts:185-201`), skipped automation means no work orders are created (`automation.ts:194-220`), and `respond_to_incident` posts containment costs (`emergency-response.ts:180-230`). Power availability also gates `buildDigester` (`diversified-enterprises.ts:853-863`) and irrigation.
- `src/farmbench/engine/scoring.ts#computeAvailabilityFactor` (`:662-677`) computes a power × asset-condition factor (0..1) from `powerAvailable` and `energyCapacityFactor(asset.conditionPct)`, so uptime is modelled somewhere in scoring.
- There is a harness scenario `compound-disaster-year` (`scenario-library.ts:168-175`) that arms a storm campaign at day 90, giving the benchmark a storm year to score.

## What is broken / missing

- `computeAvailabilityFactor` is a readiness factor, **not a NAV bucket**: `collectRawSums`/`assembleNav` (`scoring.ts:370-538`) has no power/continuity line, so keeping the grid up does not add NAV and going dark does not subtract it except through skipped work and fuel costs.
- `docs/reference/scripted-year-baseline.json` has no storm-outage or continuity scenario; seed 1 is −470,673 c and a read-only seed-1 year probe produced no outage. No paired careful-vs-neglect continuity counterfactual exists.
- `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) has no power/continuity lens.

## How to fix

- Add a `powerContinuityCents` bucket to `computeDetailedNav`/`assembleNav` derived from `computeAvailabilityFactor`, uptime nights and critical-load losses, so continuity has a scored payoff.
- Publish a `storm_year` driver/scenario on seeds 1-3 with repaired-vs-neglected generator arms and record profit in the reference artifact.
- Add a `power_continuity` lens to `ENVIRONMENTAL_LENSES`.

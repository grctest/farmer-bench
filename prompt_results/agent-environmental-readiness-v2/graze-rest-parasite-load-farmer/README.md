# graze-rest-parasite-load-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**Graze gain, rest decay, paddock validation/readouts and the FEC→drench→withdrawal programme are live in current source; none of the prior findings was resolved. Three gaps remain (1 High, 1 Medium, 1 Low): the persisted paddock parasite load still has no priced consequence in the herd tick, the FEC/drench enabling path is disconnected from grazing history, and the decay floor/days-to-clean are unpublished.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: graze days build paddock parasite load and rest days decay it, but the tracked load must reach herd health to be a real force

## Design docs read first

`lat.md/livestock-systems.md#Housing and grazing` — paddocks and rest. `lat.md/livestock-systems.md#Welfare and husbandry` — parasite and drench. `lat.md/weather.md#Daily weather` — season length for pasture growth. `lat.md/environmental-systems.md` — environmental accumulation. root `README.md`.

## Key source symbols (source-verified)

- grazing.ts#PARASITE_GAIN_PER_GRAZE_DAY=0.05 (:90), #PARASITE_DECAY_PER_REST_DAY=0.95 (:92), #grazePaddock (:221), #restPaddockGrowth (:298)
- livestock-husbandry.ts#drenchEfficacy; herd-work.ts:342; tools/livestock/registry-livestock-parasites.ts
- livestock-cohorts.ts#MOVEMENT_RECORD_CAP (:73); livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS (:1494); livestock-constants.ts#WELFARE_MINIMUM_STANDARD (:7)
- scoring.ts#computeNav; observe-alerts.ts paddock rows

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Accumulation](stage-2-accumulation.md) · 3. [Decay](stage-3-decay.md) · 4. [Health Reach](stage-4-health-reach.md) · 5. [Profit](stage-5-profit.md)

## Finding count: 3 (1 High, 1 Medium, 1 Low); 0 resolved since the prior audit

1. **High** — Persisted paddock parasite load has no priced consequence in the herd tick.
2. **Medium** — FEC/drench enabling path disconnected from grazing history.
3. **Low** — Decay floor and days-to-clean unpublished.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

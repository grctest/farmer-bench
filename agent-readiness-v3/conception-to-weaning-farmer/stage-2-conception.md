# Stage 2 — Conception

The persona wins by timing service for conception through condition, heat and protocol. `lat.md/livestock-systems#Genetics and breeding` and `#Advanced reproduction` describe the intended conception path; `lat.md/livestock-systems#Nutrition and growth` describes nutrition.

## Intended behavior

`[[src/farmbench/engine/livestock-ration.ts#conceptionProbability]]` should be the single conception model, driven by ration, condition, heat and protocol. `[[src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock]]` should settle natural and AI service, and `[[src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight]]` should resolve timed AI on the same herd without clobbering natural-service conceptions.

## What works now

- `manage_livestock action=breed` is exposed, reachable and settles real state. On an open beef herd it returned `OK`, set `breeding:{status:'bred', daysBred:0}`, wrote a `parturition` scheduled item, and stored `breedingInputs.sireBirthWeightKg=60` when supplied (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:206-534`).
- AI is a genuine priced roll: `conceptionProbability` combines semen SKU (bargain 0.45 / standard 0.68 / premium 0.75), heat-detection label (observed 1 / synchronized 0.95 / none 0.6) and tank level; a failed roll returns `CONCEPTION_FAILED` with the fee spent and the herd still open (`:371-457`). Fee and tank boil-off are modeled.
- `schedule_sync_protocol` and `get_advanced_reproduction_status` are registered and paid; `advanceReproductionNight` runs in the shared Night pass (`src/farmbench/engine/labor-system.ts:544`) and, on success, sets `breeding.status='bred'` using `conceptionProbability` with `heatDetection:'synchronized'` (`src/farmbench/engine/advanced-reproduction.ts:204-245`). A natural-service conception is preserved because the Night pass checks `stillOpen`.

## What is broken or missing now

- **Ration and condition are not conception drivers.** `conceptionProbability` (`src/farmbench/engine/livestock-ration.ts:411-441`) takes only `semenSku`, `heatDetection`, `nitrogenTankLevelPct` and optional `tMaxC`. No ration-quality or condition term exists. Condition only gates `breedingReady` at a floor of 2.5 (`src/farmbench/engine/livestock-breeding.ts:40-54`, used at `registry-livestock-husbandry.ts:278-329`), so a cow at 2.5 and one at 5.0 have identical odds (CW-04).
- **Heat is supported but never passed.** `conceptionProbability` has a `tMaxC` heat-fertility curve, but both live callers — the `breed` handler (`registry-livestock-husbandry.ts:374-378`) and `advanceReproductionNight` (`advanced-reproduction.ts:204-207`) — omit it, so heat above 32 C never cuts fertility in production (CW-04).
- **"Service timing" is not modeled as an observable heat/oestrus event.** `heatDetection` is a caller-supplied string, not derived from an animal cycle; there is no heat alert in observation. The only timing gate is `rebreedingStatus`'s 60-day voluntary wait after calving (`registry-livestock-husbandry.ts:253-273`).
- **Natural service always settles** with no probability, no fee and no roll (`:330-334`, `:458-510`); only AI has a conception model. For a calf-crop maximiser the cheapest service path is therefore deterministic, which removes the conception-risk decision the persona is built around.
- A bought-bred herd cannot be re-serviced in-year: it is already `bred`, and after calving `daysSinceBirth` restarts at 0 with the 60-day wait, so the only service window is day 1 pre-Night (consistent with the breeding-genetics audit's age-floor finding).

## Exact fixes

1. Add optional `rationQuality`, `conditionScore` and `heatDetectionSource` inputs to `[[src/farmbench/engine/livestock-ration.ts#conceptionProbability]]` and multiply them into the probability; pass `herd.conditionScore` and the evaluated ration quality from `[[src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock]]`.
2. Pass `tMaxC` from the clock/weather at both call sites (`registry-livestock-husbandry.ts:374`, `advanced-reproduction.ts:204`) so the documented heat-fertility curve is live.
3. Derive `heatDetection` from a seeded, observable oestrus event on the herd and surface a "heat now" alert in `[[src/farmbench/engine/observe.ts#buildObservation]]`, instead of trusting a caller string.
4. Give natural service a seeded conception roll with a lower fee and published probability, so service timing is a real decision rather than a free guarantee.

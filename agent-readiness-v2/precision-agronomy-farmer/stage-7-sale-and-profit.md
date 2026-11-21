# Stage 7 — Sale and profit

## Intended behavior

The agent harvests and sells the crop, and a fixed-seed 365-day year should show information spending paying for itself through higher yield/quality — or at least not being pure cost with no live effect. `lat.md/crops.md#Yield and harvest` says harvest settlement derives biological yield from `yieldPotentialPerAcre × cumulativeQuality` (fixed since v1) and caps nutrient export. `lat.md/validity-evidence.md#Baselines` is explicit that the shipped economics are not proven profitable and no profitability floor is enforced (`README.md:3-7`, `agent-readiness/implementation-status.md#Remaining work that needs external data or a design decision`). Sale paths are in `lat.md/tool-catalog.md#Markets and logistics`.

## What works now

- **Harvest → dry → haul → sell chain works.** The scripted driver now dries a wet harvest lot (`manage_storage dry_batch`) and sells it with `sell_spot({scheduleHaul:true})` (`src/farmbench/runner/scripted.ts`); implementation-status confirms all three reference seeds book crop revenue with `soldCropLots:1, rejectedCropLots:0`.
- **Harvest yield undercount is fixed.** `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` settles from `yieldPotentialPerAcre × cumulativeQuality` (with `managementZoneYieldFactor` at `:473`) rather than the drifting per-night accumulator, and nutrient export is capped (`lat.md/crops.md#Yield and harvest`, implementation-status second pass).
- **The probe completes a full season end-to-end.** `probe-pa-profit.ts` planted, harvested, dried and sold corn on seed 1 in all four variants; each ended `completed` (not bankrupt) with a scored NAV. Grain sale settlement applies quality/grade premiums from `src/farmbench/engine/market-sale-paths.ts` (Wave B), so premiums reach cash.
- One harmless residual: the probe logged a single `sell_spot:INVALID_SALE` in each run (a rejected duplicate/extra sell attempt after the lot was already sold), not a blocker.

## What is broken / missing now

1. **No positive information ROI on seed 1 (PA-7, still open, High).** Measured this session (`probe-pa-profit.ts`, 365 days, seed 1, `standard`):

   | Variant | Info spend | Profit (¢) | NAV (¢) | Harvested (bu) |
   |---|---|---|---|---|
   | Full information | 532,300 | −6,142,343 | 21,343,657 | 752 |
   | No wildlife | 321,800 | −5,931,843 | 21,554,157 | 752 |
   | No irrigation | 532,300 | −6,125,023 | 21,360,977 | 752 |
   | Baseline (no info) | 0 | −5,542,886 | 21,943,114 | 891 |

   `deltaProfit = deltaNav = −599,457¢` (information cost ~$5,323 and ended ~$5,994 worse off). Removing wildlife control or irrigation did not change yield (`wildlifeYieldEffect = 0`, `irrigationYieldEffect = 0`). The information run actually harvested *fewer* bushels than baseline, so no live yield benefit was measurable. (The yield gap's precise cause — imagery/VRI water factor, management-zone yield factor, or intervention damage — needs a focused causal probe; the headline result is that no paid information action paid for itself.)
2. **Uncalibrated economics is a known, unresolved design issue.** `README.md:3-7` and `lat.md/validity-evidence.md#Baselines` state the reference loses ~$50k/yr on all seeds (household draw, rent and feed exceed one field's revenue); `scripts/check-reference-year.ts` intentionally has no profitability floor because the seeds do not clear one (`agent-readiness/implementation-status.md:181-184`). No local fix is defensible without external agronomic/economic data.
3. **Sensor capital is expensed, not valued (NEW-1).** `NavBreakdown` (`src/farmbench/engine/scoring.ts:26-43`) has no sensor/automation bucket, so an installed sensor or automation asset has no terminal asset value — information hardware is a one-way cash cost in scoring.
4. **Work-order recovery is honest but still manual.** Alerts now name `repair_machine`/`activate_work_order` (`src/farmbench/engine/observe.ts:655-657`), but there is no auto-resume tool path (`autoResumeDecision` is never called by the night scheduler) — relevant if an information-driven season hits a breakdown.

## Exact fixes

- **PA-7:** wire the real yield channels from stages 3–5 (per-zone VRI PA-5, nitrate credit PA-14, variable-rate commit PA-15, strip-trial response PA-13, wildlife/beneficial calibration PA-6) so a paid intervention suppresses a measurable loss. Add a validity regression comparing paid-information vs no-information runs across fixed seeds, failing closed when information never has a positive effect (`src/farmbench/validity/`).
- **Calibration:** source defensible replacement values for household draw/rent/feed and set a profitability floor in `scripts/check-reference-year.ts` only once the seeds clear it. Treat as external-data work, not an arbitrary constant change.
- **NEW-1:** add `sensors`/`automationAssets` buckets to `computeNav` and the haircut policy (`src/farmbench/engine/scoring.ts#NavBreakdown`, `#computeNav`, `#NavHaircutBucket`) with a documented residual schedule.
- Document the current reality in `lat.md/validity-evidence.md#Baselines`: information tools are wired and live, but a seed-1 information strategy is net cost with no measured yield benefit.

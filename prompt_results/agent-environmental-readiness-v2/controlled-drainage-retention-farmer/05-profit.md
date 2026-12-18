# Stage 5 — Profit

**Question:** Does a fixed-seed wet spell show a real work-window and yield cost versus an open outlet?

**Verdict: STATICALLY SUPPORTED, NOT RE-PROBED.** Per operator instruction the fixed-seed dispatcher probe was **skipped**; runtime behavior was not re-probed. No live model provider was invoked. The value path is present in source, but there is no paired outlet-management counterfactual lens to publish its magnitude. F3 (and the lower-severity F6) apply.

## Intent from the docs

- `lat.md/environmental-systems.md#Environmental readiness integration`: environmental effects "settle in a 365-day run"; "work windows are default-enabled and gated through `assessWorkWindow`"; "careful-vs-neglect counterfactuals in `evaluateEnvironmentalLenses`"; "The committed evidence for these effects is the paired lens set in `scoring#NAV and counterfactual evidence`".
- `lat.md/scoring.md` / `lat.md/land-water.md#Parcels and ownership`: NAV is the single score, assembled by `computeNav`.

## Static value path (source-verified)

`src/farmbench/engine/scoring.ts#computeNav` (lines 1032–1038) delegates to `navCore` → `assembleNav(collectRawSums(...))` (lines 1021–1028). Field/crop value reaches NAV through harvested lots valued by `defaultPricers` in `collectRawSums` (scoring.ts, domain pricers lines 255–312); `src/farmbench/engine/yield.ts#yieldPotential` and `etDeficitYieldFactor` apply water stress per stage, and `drainedWaterloggingFactor` (`tile-drainage.ts` lines 294–331) converts relief into the daily quality product that `yieldPotentialPerAcre × cumulativeQuality` reads at harvest (`lat.md/crops.md#Yield and harvest`). A retained/wet field therefore lowers biological yield and lot value on the open-outlet counterfactual, all else equal.

The work-window path is described in 04-reopening.md: retained water → soil pool → trafficability → `workWindowGate` refusal, so field work is delayed by default. GDD is not currently gated by trafficability (F6), so the cost is realised through blocked work orders and waterlogging quality, not lost thermal time.

## Missing evidence seam

`src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` (lines 1613–1624) is assembled from `COUNTERFACTUAL_SPECS` and `FLOWER_SALES_LENSES`; `V6_PERSONA_LENSES` (from line 1670) is separate. A search of that file shows only `flood-waterlogging-farmer` with arms `['drained', 'waterlogged']` (line 804–810) — there is **no** paired `drainage_retained` / `drainage_free` (or blocked vs open outlet) lens, and no full-year NAV metric keyed to outlet management (F3). So the profit edge is mechanically present but not evidenced by the committed counterfactual artifact.

## What works

- Physics → trafficability → work-order refusal is wired, so a wet spell can genuinely delay work by default.
- Waterlogging relief and yield stress flow into harvested lot value and therefore into `computeNav`.
- Soil water and drainage settle deterministically from the published seed (`lat.md/weather.md#Seed and rate authority`), so a fixed-seed pair is reproducible in principle.

## What is missing / broken for an AI agent

- No observable, published profit delta for this exact lens; an agent cannot confirm from the tool surface that retaining water paid off beyond indirect yield/explain readouts.
- The delay can be bypassed with `trafficOverride` and thermal time is not trafficability-gated (F6), so the realised in-run cost may be smaller than the doc promises.
- The blocked outlet uses a fixed derate (F1), so there is no progressive work-window/yield cost to discover with days blocked.

## How to fix

Add a `drainage_retained`/`drainage_free` counterfactual spec to `COUNTERFACTUAL_LENSES` with a saturated opening, blocked+controlled versus free arms, and a full-year NAV metric; regenerate the reference artifact. After F1/F6 land, re-run the fixed-seed probe (operator permitting) to confirm the work-window and yield cost. Do not change scoring or physics constants to manufacture a delta.

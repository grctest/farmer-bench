# Stage 5 — Profit

**Verdict: Settlement is live; the published fixed-seed counterfactual is absent for this lens.**

## Design intent

`lat.md/environmental-systems.md#Environmental readiness integration` says environmental quality is priced into NAV by `computeNav` and that careful-vs-neglect counterfactuals live in `runner/lifecycle-drivers-environmental.ts`. `lat.md/finance.md#Night settlement` covers the nightly posting.

## What works

- [source-verified] The potato lot's engine-controlled `valueCents` (set from the cure/timing grade) is what `sell_spot` and other sale paths settle (`market-system.ts` sale section; `tools/registry/markets-tool-sell-spot.ts`); `scoring.ts#computeNav` (`:757`) values remaining inventory, so a blight-downgraded lot lowers NAV even if unsold.
- [source-verified] A generic proxy counterfactual machinery exists: `lensCounterfactualSpec` (`lifecycle-drivers-environmental.ts:1750-1757`), `runLensCounterfactual` (`scenario-library.ts:788-829`) and `cropLens` helper (`:444-453`).

## What is broken or missing for the agent

- [source-verified] This lens id is **not registered**: `lifecycle-drivers-environmental.ts` publishes 134 `-farmer` lens ids, and none contains `potato`, `blight`, or this prompt's id. `lensCounterfactualSpec('potato-late-blight-wet-canopy-farmer')` would throw `unknown counterfactual lens` (P-02).
- [committed-artifact] The closest published analogue is `cropLens('humidity-leaf-wetness-disease-farmer', …)` at `lifecycle-drivers-environmental.ts:781-786`; it prices a generic disease proxy, not a protected-vs-neglected potato field.

## How to fix

- Add `cropLens('potato-late-blight-wet-canopy-farmer', 'potato blight grade', 160, 55, [spray in window …], [no spray …])` beside the humidity lens, and add a paired seed-1 assertion that the protected arm's NAV exceeds the neglected arm's (P-02).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Settlement path is live; no paired lens (Medium) remains open.

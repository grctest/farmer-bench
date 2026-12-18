# Stage 7 — Profit

Question: does a fixed-seed year reward weather-aware aeration, or is grain moisture cosmetic?

## What works

- **source-verified** moisture is not cosmetic: it moves lot quantity/value, spoilage clocks and
  sale grade (`drying.ts:2188-2262`; `effectiveGradeForLot` `:1382-1473`), and aeration costs real
  fan cash (`:2197-2209`) while drying costs fuel (`storage.ts:1407-1436`). Weather genuinely
  changes the equilibrium (`weather.ts:517-548`; `drying.ts:2184-2187`), so the decision has a
  season-dependent payoff.
- **source-verified** a named paired lane now exists: `ambient-humidity-aeration-farmer`
  (`lifecycle-drivers-environmental.ts:1114-1120`) is exported through `COUNTERFACTUAL_LENSES`
  (`:1613-1624`), so the previous report's "no lens" claim is stale.

## Gaps

- **source-verified + committed-artifact (Medium, AHA-03)** the lane is a hand-authored opening-state
  lot patch: `lotLens` just replaces `CF-LOT` with `{valueCents: 110_000, grade: 'US No. 1'}` versus
  `{valueCents: 35_000, grade: 'sample'}` (`lifecycle-drivers-environmental.ts:593-608`,
  `:1114-1120`). It never calls `manage_storage aerate` or `aerateGrainLot`, and it is not marked
  `proxy: true` even though the seam is a synthetic value difference. The committed artifact
  records exactly the hand-picked `deltaCents: 75000` (`docs/reference/scripted-year-baseline.json:880-888`).
  It therefore cannot show that weather-aware aeration beats un-aerated storage.
- **source-verified (Medium, AHA-02)** aeration can lose money on a humid seed (rewetting plus fan
  cost) with no warning, and nothing in a one-day proxy would reveal that.
- **source-verified (High, AHA-01)** the unreachable-for-60C-crops / unavoidable-for-beans heat
  path means the "avoid dockage" half of the persona cannot be exercised deliberately.

## Fix

- Replace the proxy with a lens that runs the real tools over a multi-week window (a damp opening
  lot, `manage_storage action=aerate` versus none, NAV/moisture/value/fan-cost metrics), or at
  minimum mark the existing lane `proxy: true` and document that it prices only the lot-value
  difference.
- Wire the dryer setpoint so the heat-damage arm is reachable and controllable.
- Publish a moisture-direction warning so a humid-day aeration is a visible decision.

# Path 5 - Proxy lanes collapse without a proxied seam

Claim under test: with no proxied seam transform, each `proxy:true` lane delta
must be zero (`lat.md/scoring.md#Evidence and counterfactual lanes`).

## Source evidence (source-verified)

- `LensCounterfactualSpec.proxy` (`src/farmbench/runner/lifecycle-drivers-environmental.ts`)
  marks a lane whose mechanic is advisory-only and whose seam is a priced
  proxy; `proxyLens` sets it. Published proxy lanes include the flower buyer
  lenses (florist direct bunch quote, cull disposal avoidance, bouquet
  value-added quote, florist contract quote, grade premium).
- `runLensCounterfactual` runs both arms through the paired lifecycle drivers on
  one seed, reads the lane metric, and sets `pass` only when careful minus
  control is strictly positive; a lane with no seam transform would produce a
  zero delta and fail, not mint value.
- `publishLensCounterfactual` trims to published fields while retaining `proxy`
  and `pass`.
- The committed artifact `docs/reference/scripted-year-baseline.json` holds 120
  paired lens entries on seed 3 (`check-reference-year.ts` recomputes them);
  the separate v6 persona registry is not among them (no `v6-` ids).
- `gateDirectValueLaneSeams` fails closed if a direct-value persona lane names
  a non-state-derived seam, drives no registered step or passes a
  caller-authority price key.

## Observed state changes

None in a live run: the harness transforms an opening state and runs two
counterfactual arms inside the reference script.

## Rejection codes

Harness failures (`RangeError` on malformed specs, gate failures).

## Score effect

None on live NAV. Proxy deltas are relative evidence recorded in the reference
artifact, marked `proxy: true`.

## Verdict

PASS (source-verified): a proxy lane prices exactly its declared proxy seam and
is excluded from the official 120-lens registry only by id; it cannot credit an
agent's run.

# Path 5 - Proxy lanes collapse without a proxied seam

Claim under test: with no proxied seam transform, each `proxy: true` lane delta
must be zero (`lat.md/scoring.md#Evidence and counterfactual lanes`).

## Source evidence (source-verified)

- `LensCounterfactualSpec.proxy`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts:201-216`) marks a
  lane whose mechanic is advisory-only and whose seam is a priced proxy;
  `proxyLens` sets it (1541-1543). Proxy lanes include the seven flower buyer
  lenses (1552-1607) and the v6 persona lanes (1670-1820).
- `runLensCounterfactual` (`src/farmbench/runner/scenario-library.ts`) runs both
  arms through the paired lifecycle drivers on one seed, reads the lane metric,
  and sets `pass` only when careful minus control is strictly positive; a lane
  with no seam transform yields zero and fails rather than minting value.
- `publishLensCounterfactual` trims to published fields while retaining `proxy`
  and `pass` (scenario-library.ts:934, 966-984).
- `gateDirectValueLaneSeams` is called by `runV6PersonaCounterfactuals` and fails
  closed when a direct-value lane names a non-state-derived seam, drives no
  registered step or passes a caller-authority price key
  (`src/farmbench/validity/persona-lanes.ts`).
- The committed artifact `docs/reference/scripted-year-baseline.json` holds the
  120 paired lenses on seed 3 (`check-reference-year.ts` recomputes them); the
  separate v6 persona registry is not among them (no `v6-` ids).

## Observed state changes

None in a live run: the harness transforms an opening state and runs two
counterfactual arms inside the reference script.

## Rejection codes

Harness failures (`RangeError` on malformed specs, gate failures).

## Score effect

None on live NAV. Proxy deltas are relative evidence in the reference artifact,
marked `proxy: true`.

## Verdict

PASS (source-verified): a proxy lane prices exactly its declared proxy seam and
cannot credit an agent's run.

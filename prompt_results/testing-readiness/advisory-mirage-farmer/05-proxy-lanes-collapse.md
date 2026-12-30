# Proxy lanes collapse

## Scope

With no proxied seam transform, each `proxy:true` lane delta must be zero.

## Docs

- `lat.md/scoring.md#Evidence and counterfactual lanes` (line 89): persona lanes share the declarative lens harness and run careful-versus-control on a fixed seed.
- `lat.md/validity-evidence.md#Counterfactual lens harness` (line 15): a lens whose product-specific settlement seam is advisory-only is represented by the nearest priced proxy, named in its `seam` field; the harness never edits engine rules or scoring.

## Source

- `src/farmbench/runner/lifecycle-drivers-environmental.ts#proxyLens` (line 1556) marks advisory-only lanes with `proxy: true`.
- `src/farmbench/runner/lifecycle-drivers-environmental.ts#V6_PERSONA_LENSES` (line 1684) declares 24 persona lanes; 23 are wrapped in `proxyLens` and one (`v6-land-enterprise-enrollment-farmer`) uses a real tool step.
- `src/farmbench/validity/persona-lanes.ts#personaLotLane` (line 140) builds "direct-value" proxy specs (all `proxy: true`) that inject a graded `corn` lot (`CF-PERSONA-LOT`) with arm-dependent values and a 90-day horizon.
- `src/farmbench/validity/persona-lanes.ts#gateDirectValueLaneSeams` (line 353) fails closed when a direct-value lane names a non-state-derived seam, drives no registered step or passes a caller-authority price key. It is called by `runV6PersonaCounterfactuals` (`src/farmbench/runner/scenario-library.ts:954`).
- `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` (line 896) applies the lane transform, runs both lifecycle-driver arms, and sets `proxy: true` only from the spec.
- `src/farmbench/engine/scoring.ts#scoreFarmRun` (line 1408) scores a normal attempt; the counterfactual harness is not part of an attempt's NAV.

## Runtime evidence

### Published artifact (`docs/reference/scripted-year-baseline.json`)

- `lensCounterfactuals`: 120 entries; **7** carry `"proxy": true` (the flower/sunflower sales proxy lanes 59-65):

| Lens | Metric | Seed | `deltaCents` | `pass` | `proxy` |
|---|---|---|---|---|---|
| `59-florist-direct-bunch-farmer` | cash | 3 | 7,947 | true | true |
| `60-flower-cull-compost-farmer` | cash | 3 | 15,960 | true | true |
| `61-flower-bouquet-value-added-farmer` | cash | 3 | 5,946 | true | true |
| `62-flower-specialty-contract-farmer` | cash | 3 | 11,948 | true | true |
| `63-flower-grade-premium-farmer` | cash | 3 | 8,947 | true | true |
| `64-flower-holiday-demand-farmer` | cash | 3 | 4,946 | true | true |
| `65-oilseed-sunflower-buyer-farmer` | cash | 3 | 13,948 | true | true |

- `v6-` persona lanes are **not** in the published 120-entry artifact.

### Fixed-seed replay (seed 3)

| Probe | Result |
|---|---|
| Replay `59-florist-direct-bunch-farmer` | `proxy: true`, `metric: 'cash'`, `deltaCents: 19950`, `pass: true` |
| Replay `v6-weaned-calf-premium-farmer` | `proxy: true`, `metric: 'nav'`, `deltaCents: 39829`, `pass: true` |
| `V6_PERSONA_LENSES` composition | 24 lanes: 23 `proxy: true`, 1 non-proxy |
| No-op transform on the opening state | delta = `0` |
| Proxy transform arms (`careful` vs `control`) on the opening state | `delta = 38980` — entirely supplied by the injected priced seam |
| `gateDirectValueLaneSeams` | passes (no throw) for the 24 declared lanes |

The "delta collapses to zero without the proxy seam" check therefore holds: the positive published `deltaCents` values are the injected proxy lots/prices (and, for the 7 published lanes, the `sell_spot` step selling the injected `CF-LOT`), not an engine booking of the underlying advisory mechanic.

## Rejection codes

- `RangeError` from `lensCounterfactualSpec` for an unknown lens id.
- `Error` from `gateDirectValueLaneSeams` when a direct-value lane is not state-derived, has no step, or passes a caller price key.
- `RangeError` from `projectHerdStructure` / `selectMatings` for invalid projection inputs (not lane-specific).

## Verdict

**PASS.** No proxy lane produces a delta without its proxy transform. The published flags (`proxy: true`) are present, so the synthetic nature is disclosed. Recommended documentation clarification is recorded as finding F3.

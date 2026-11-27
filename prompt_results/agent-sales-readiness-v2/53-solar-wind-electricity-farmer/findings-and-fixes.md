# Findings and fixes — 53-solar-wind-electricity-farmer

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## F-01 — Committed season evidence is an injected proxy, not a metered sale (Medium)

**Evidence (source-verified):** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1381-1387` lens 53 injects power availabilityFactor; `src/farmbench/engine/scoring.ts:450-452` is the only consumer; baseline `deltaCents 1320000`, `seed 3`.

**Fix:** Add a lane calling `convert_field_to_energy` + `settle_energy_contracts`, assert cash delta and perturbed-solar sensitivity; retire the proxy lane.

## F-02 — Contracted floor keeps 40% of revenue flat (Medium)

**Evidence (source-verified):** `src/farmbench/engine/diversified-enterprises.ts:105` floor 0.4; `:809-818` pays `max(floor, metered)`; `src/farmbench/tools/registry/diversification.ts:211-227` feeds real weather.

**Fix:** Publish floor and metered components separately and add a low-resource counterfactual.

## F-03 — Decommission pays only on explicit all-site retirement (Low)

**Evidence (source-verified):** `src/farmbench/engine/diversified-enterprises.ts:616-632`; `src/farmbench/tools/registry/diversification.ts:675-745` ignores `enterpriseId`.

**Fix:** Accept a site id and add a due-day night sweep.

## F-04 — No runtime probe could be executed (Low)

**Evidence (environment):** No bun; Node cannot load TS CLI (bun: scheme, intermittent EIO).

**Fix:** Run seed-1 scripted year on a Bun host and attach cash delta.

## Fix order
1. F-01 (real energy lane). 2. F-02 (floor/metered split). 3. F-03 (per-site retirement). 4. F-04 (probe).

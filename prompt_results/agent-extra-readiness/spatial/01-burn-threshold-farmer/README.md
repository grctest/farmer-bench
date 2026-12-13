# Burn-threshold farmer audit

Lens: per-cell burn thresholds match the legacy scalars and never mean-dilute partial coverage, across the public tool surface and a 365-day season.

**Verdict: NOT READY** (2 High, 5 Medium, 2 Low)

Evidence policy: source-only audit. No dispatcher probe, app run, full test suite or live model provider was used, per `_rerun/RULES.md`. Every finding cites a file/symbol pair and its live-caller chain; runtime behavior is marked **not re-probed**.

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation: what the agent can see about cell nutrient/spray state |
| [stage-2-threshold-table.md](stage-2-threshold-table.md) | Threshold table versus legacy scalar triggers |
| [stage-3-burn-evaluation.md](stage-3-burn-evaluation.md) | Burn evaluation on a half-covered, over-rate pass |
| [stage-4-partial-coverage.md](stage-4-partial-coverage.md) | Partial coverage and `workedFraction` |
| [stage-5-live-callers.md](stage-5-live-callers.md) | Live callers of the burn helpers |
| [stage-6-ruleset-gating.md](stage-6-ruleset-gating.md) | Ruleset/data-presence gating |
| [stage-7-damage-settlement.md](stage-7-damage-settlement.md) | Burn/spray damage to quality, yield and NAV |
| [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md) | Evidence a fixed-seed year can produce |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | What was verified, what was not re-probed |

## Core reading

- `lat.md/spatial-internals.md#Cell nutrient and spray health`
- `lat.md/spatial-realism.md#Grid truth`, `#Level of detail`
- `lat.md/simulation.md#Tick ordering`
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`
- `src/farmbench/engine/spatial-nutrients-spray-health.ts`
- `src/farmbench/engine/spatial/grid-tick.ts`
- `src/farmbench/engine/spatial/kernels.ts`

## Headline

The threshold magnitudes are a single shared authority and the grid `q_day` rollup does reach harvest valuation. The break is upstream: neither per-zone fertilizer nor per-zone spray damage is ever written into the grid rasters or the quality accumulators that the burn evaluation reads, so a tool-driven over-application cannot produce a per-cell burn in a live run.

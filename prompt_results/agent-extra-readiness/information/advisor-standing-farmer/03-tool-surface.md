# 03 — Tool surface

## Documented contract

The prompt asks whether `get_advice`, `get_info_network` and `get_standing` surface both the standing band and the advice.

## Source

- `get_advice` — `src/farmbench/tools/registry/info-advice.ts:271`, registered at `src/farmbench/tools/registry.ts:145`.
- `get_standing` — `src/farmbench/tools/registry/observe.ts:1519`, registered at `registry.ts:135`.
- `get_info_network` — `src/farmbench/tools/registry/observe.ts:1625`, delegates to `informationNetworkSnapshot` in `src/farmbench/tools/registry/info-economy.ts:144`.

## Observed payload shapes (seed 1, `probes/probe-standing-advice.seed1.out`)

| Tool | Band surfaced | Weighting surfaced | Advice surfaced |
|---|---|---|---|
| `get_advice` (free) | `standing` | `appliedWeighting` | `advice`, `lines`, `sources` |
| `get_advice` (paid) | `standing` | `appliedWeighting` | `observation`, `accuracy`, `bias` |
| `get_standing` | `standing` + per-counterparty `reputation[].band` | none | none |
| `get_info_network` | none (`hasStanding: false`) | none | none |

The `get_info_network` snapshot keys are `rumours, knowledgeFlags, adviceVisits, sensors, installedSensorCount, subscriptions, scouting, stripTrials, marketingPlan, marketingPlanEvaluation, forecastSubmissions, catalogue` — no standing, no weighting, no advice read. It is an info-network inventory, not an advice readout.

## Findings

- `get_standing` exposes a band but no weighting; `get_advice` exposes both but no per-source band. `get_info_network` exposes neither. There is no single call that shows "advisor band → weighting → resulting advice" end-to-end.
- The `standing` field on `get_advice` is the farm credit band, while the `standingBand` field on a `buyer_reputation` or delivered price signal is the *buyer* reputation band from `reputationBand` (`src/farmbench/engine/reputation.ts:93`). Two different concepts share the word "standing" across payloads without disambiguation. Probe output for `topic=buyer_reputation` shows `standing: "good"` beside `standingBand: "neutral"`.
- The `get_advice` input schema (`info-advice.ts:278`) has no `standing`/weighting argument, so an agent cannot test or override the weighting through the public tool; it can only observe the farm's current finance state.

## Fix

Add `standing` and `appliedPrecisionBandCents` to `informationNetworkSnapshot` (or clearly document `get_info_network` as network-only), and rename the two standing concepts in payloads (`creditStanding` vs `counterpartyStanding`). See `findings-and-fixes.md` F2 and F3.

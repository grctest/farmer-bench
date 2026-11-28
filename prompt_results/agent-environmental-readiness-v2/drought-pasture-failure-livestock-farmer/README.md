# Drought–pasture-failure livestock farmer — audit index (re-run)

## Scope and evidence basis

Re-run of prompt 28 against current source at commit `b22a8a34`. Narrow lens: declared drought raises per-head water demand while withering pasture; grazing growth, feed reserves and forage disaster aid decide survival. Crop irrigation hardware, breeding and marketing are out of scope.

**Evidence labels**

- `source-verified` — checked by direct read of current `src/farmbench/...` symbol and line.
- `committed-artifact` — checked against `lat.md` remediation docs or `docs/reference/scripted-year-baseline.json`.
- `runtime-probed` — fixed-seed dispatcher/lifecycle probe executed. **None re-executed in this re-run**; no live model provider invoked.

## Verdict

The drought-survival mechanics are **live and consequential**: a single `droughtActiveForState` authority now unifies declared events and climate regimes for the herd tick, observation, forage and bees; the 1.5× water demand is applied in the nightly sufficiency path; pasture growth is withered; reserves and mortality settle; and disaster aid pays out. Four residual gaps remain, chiefly a second projection in `get_herd_status` that still uses regime-only drought and a water-shortfall notice that ignores the multiplier.

**Current open finding count: 4** (2 MEDIUM, 2 LOW). See `findings-and-fixes.md`.

## Stage map

| Stage | Document | Bottom line |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `buildObservation` uses the unified drought authority; `get_herd_status` does not. |
| 2. Drought declaration | [stage-2-drought-declaration.md](stage-2-drought-declaration.md) | `droughtActiveForState` unifies event + regime across the live paths. Works. |
| 3. Water demand | [stage-3-water-demand.md](stage-3-water-demand.md) | 1.5× applied in sufficiency, but not in the stock-water notice. |
| 4. Pasture failure | [stage-4-pasture-failure.md](stage-4-pasture-failure.md) | Growing-season gate and 0.1× drought growth live. Works. |
| 5. Feed reserves | [stage-5-feed-reserves.md](stage-5-feed-reserves.md) | Cover days and mortality settle; no drought-loss readout. |
| 6. Forage disaster aid | [stage-6-forage-disaster-aid.md](stage-6-forage-disaster-aid.md) | Eligibility and payout live; validation errors lose field paths. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Committed paired `watered` vs `pasture-failed` lens exists. |

## Previously reported, now fixed

- **Drought authority split across tick/observation/forage/bees (was HIGH).** `events.ts:117-125` now exposes `droughtActiveForState` and it is consumed at `livestock.ts:354`, `observe-views.ts:2260` and `forage.ts:593`. `source-verified`. A residual in `foundation.ts:531-533` is re-flagged as F1 below.
- **No realized drought readout (partially).** `droughtForageFactor` is now published in observation (`observe.ts:930`, `observe-views.ts:2259-2261`); the mortality-cents sub-item remains open as F4.
- **No committed drought counterfactual.** Lens `drought-pasture-failure-livestock-farmer` is declared at `lifecycle-drivers-environmental.ts:831` and present in the reference artifact. `committed-artifact`.

Ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

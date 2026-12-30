# Livestock heat-load farmer — agentic readiness audit

Audit of the FarmBench heat-resilience tech tree through the public tool surface over a full 365-day season (fixed seed `1`). Prompt: `prompts/environmental-prompts/22-livestock-heat-load-farmer.md`. Re-derived from current source on 2026-12-28.

## Verdict

**Pass — the heat loop is live, consequential and profitable to mitigate, and the readiness findings are fixed in the current tree.**

All eleven findings (F1–F11) from the 2026-12-28 audit are implemented at the root cause and verified by targeted tests on 2026-12-30 (see "Implementation status" in [findings-and-fixes.md](findings-and-fixes.md)). Unmanaged layers pay the heat-intake factor once; shelter intake relief is graded (barn > field shelter > windbreak); timed-AI conception reads relative humidity; heat outlook warnings cover every species with a 5-day seeded window; ration/status reads publish `heatIntakeFactor` and heat-adjusted feed/water; `HERD_ATTRITION` names the dominant-loss remedy and reports an estimated (not booked) loss; ventilation carries a nightly power cost and stops when power is unavailable; and the `livestock-heat-load-farmer` lens is a real shelter/ventilation counterfactual with a positive seed-3 NAV delta.

The committed counterfactual reference deltas/hashes were not regenerated after the F2 lens treatment change (operator directive); the intentional drift is recorded in [findings-and-fixes.md](findings-and-fixes.md).

## Evidence classes

- `source-verified` — read in the current `src/` or `lat.md/` tree.
- `runtime-probed` — exercised against the current engine with seed `1` in an ephemeral Bun probe (no live model provider, no repository mutation).
- `runtime-observed` — value or envelope printed by a probe.

## Report contents

- [verification.md](verification.md) — anchors checked and probe reproductions.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and file/symbol-level fixes.
- [01-orientation.md](01-orientation.md) — daily tMax, thermal bands, herd status, ration scores, shelter inventory.
- [02-thermal-band-detection.md](02-thermal-band-detection.md) — bands, thresholds, humidity, and when heat stress starts.
- [03-intake-ration-response.md](03-intake-ration-response.md) — heat-adjusted intake and gain/milk math.
- [04-shelter-mitigation.md](04-shelter-mitigation.md) — shelter/ventilation actions and real state mutation.
- [05-fertility.md](05-fertility.md) — heat fertility, conception and pregnancy loss.
- [06-hazards.md](06-hazards.md) — condition drift, heat hazards and warning order.
- [07-profit.md](07-profit.md) — does a fixed-seed year reward mitigation?

## Primary sources

- Design: `lat.md/livestock-systems.md` (Nutrition and growth; Welfare and husbandry), `lat.md/nutrient-herd-detail.md` (Body condition and hazards; Reserves and mortality), `lat.md/weather.md` (Daily weather), `lat.md/environmental-systems.md` (Worker safety), `lat.md/tool-domains.md` (Schema fallbacks), `lat.md/tool-catalog.md` (Crop and animal expansion), `README.md`.
- Engine: `src/farmbench/engine/livestock-ration.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/engine/advanced-reproduction.ts`, `src/farmbench/engine/livestock-genetics.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe-alerts.ts`.
- Tools: `src/farmbench/tools/livestock/registry-livestock-followups.ts`, `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`, `src/farmbench/tools/registry/foundation.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`.
- Evidence lane: `src/farmbench/runner/lifecycle-drivers-environmental.ts`.

## Headline findings

| Severity | Finding |
|---|---|
| High | Unmanaged layer flocks double-pay the heat-intake penalty (`0.49x` at 41 °C instead of `0.7x`). |
| High | `livestock-heat-load-farmer` counterfactual is a generic healthy/weak state patch, not heat or shelter mitigation. |
| Medium | Timed-AI Night path ignores relative humidity in the fertility THI. |
| Medium | Shelter intake relief is not graded: windbreak, field shelter and barn all give the same intake recovery. |
| Medium | Heat warnings cover only layers, feedlots and broilers; forecast noise can skip the day before a 38–41 °C day. |
| Medium | `evaluateRation` / `herdRationStatus` / water sizing do not consume heat, so rations are not heat-adjusted. |


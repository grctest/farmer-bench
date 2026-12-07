# Stage 3 - Economic threshold floor

`economicThresholdForSpecies` is the single threshold authority and is used both by
the damage path and by the install decision. A below-threshold pressure does not
command a purchase. The threshold arithmetic, however, saturates its max-loss term,
which makes the floor economically optimistic.

## Evidence matrix

| Gate | Symbol | Source | Evidence | Result |
|---|---|---|---|---|
| Exposed | `economicThresholdPressure` | `src/farmbench/engine/pests.ts:1022-1059` | source-verified | `cost / (cropValue * maxLoss * efficacy)`, clamped 0..1 |
| Exposed | `economicThresholdForSpecies` | `src/farmbench/engine/wildlife.ts:322-339` | source-verified | Single authority; omitted control -> cheapest targeting control |
| Reachable | damage-path gate | `src/farmbench/engine/wildlife.ts:524-525` | source-verified | `if (speciesPressure < pressureFloor) continue;` |
| Reachable | install gate | `src/farmbench/engine/wildlife.ts:677-686`; `tools/registry/wildlife.ts:134-143` | source-verified | `requireEconomicPayback` defaults true in the public tool; below threshold -> `BELOW_ECONOMIC_THRESHOLD` before any ledger write |
| Effective | preventable-loss pricing | `src/farmbench/engine/wildlife.ts:366-388` | source-verified | `maxLossPct = min(0.18, sum(pressure*damage*exposureDays))` |

## Trace

- Threshold: `economicThresholdForSpecies('vole')` uses the cheapest control targeting
  vole, `rodent_control` (1,400 c/ac, 0.62 efficacy), and
  `maxYieldLossPct = min(0.18, 0.05*120) = 0.18`, so
  `threshold = 1400/(100000*0.18*0.62) = 0.1254`.
- Damage path: below 0.1254 the species contributes no damage (`:524-525`).
- Install: `wildlifeTreatmentDecision(...).treat = effectivePressure >= threshold && netBenefit > 0`
  (`:391`); with `requireEconomicPayback` true the handler refuses when false.

Arithmetic consequence: `pressure*damage*exposureDays` for vole is `pressure*6`, which
already reaches the 0.18 cap at pressure 0.03. So any pressure at or above the 0.1254
threshold is priced as a full 18% preventable loss, while the damage path applies
`pressure*0.05` per tick and averages it over the season. See `WLD-VOLE-03`.

## Gate verdict

Exposed/Reachable/Executed: **pass** (floor is live and gates both paths).
Effective: **partial** - the floor exists but its economic magnitude is overstated.

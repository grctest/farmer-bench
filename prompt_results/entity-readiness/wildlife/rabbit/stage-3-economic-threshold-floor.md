# Stage 3 - Economic threshold floor

`economicThresholdForSpecies` is the single threshold authority and gates both the
damage path and the install decision. Below-threshold pressure does not command a
purchase. The max-loss term saturates, so the floor is economically optimistic.

## Evidence matrix

| Gate | Symbol | Source | Evidence | Result |
|---|---|---|---|---|
| Exposed | `economicThresholdPressure` | `src/farmbench/engine/pests.ts:1022-1059` | source-verified | `cost/(cropValue*maxLoss*efficacy)` clamped 0..1 |
| Exposed | `economicThresholdForSpecies` | `src/farmbench/engine/wildlife.ts:322-339` | source-verified | Single authority; cheapest targeting control by default |
| Reachable | damage-path gate | `src/farmbench/engine/wildlife.ts:524-525` | source-verified | `if (speciesPressure < pressureFloor) continue;` |
| Reachable | install gate | `wildlife.ts:677-686`; `tools/registry/wildlife.ts:134-143` | source-verified | Payback enforced by default; refusal before ledger |
| Effective | preventable-loss pricing | `wildlife.ts:366-388` | source-verified | `maxLossPct = min(0.18, sum(pressure*damage*exposure))` |

## Trace

- `wildlifeExposureDaysForSpecies('rabbit') = min(120, 90-0) = 90` (`:311-318`).
- `maxYieldLossPct = min(0.18, 0.035*90) = min(0.18, 3.15) = 0.18`.
- Cheapest rabbit control is `repellent` (900 c/ac, 0.38), so
  `threshold = 900/(100000*0.18*0.38) = 0.1316`.
- Damage is skipped below 0.1316 (`:524-525`); install is refused below it when
  `requireEconomicPayback` is true (`:684-686`).

Arithmetic consequence: `pressure*3.15` hits the 0.18 cap at pressure 0.057, so every
pressure at or above the 0.1316 threshold is priced as a full 18% preventable loss,
while the damage path applies `pressure*0.035` per tick and averages it. See
`WLD-RABBIT-03`.

## Gate verdict

Exposed/Reachable/Executed: **pass**. Effective: **partial** (magnitude overstated).

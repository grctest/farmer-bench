# Gate 4 — Propagating

**Verdict: Partial.**

Pen-wide spread of one BRD case is real and source-backed. Cross-pen coupling is limited to
a seeded neighbour introduction multiplier; shared bunk, water, crew and scale do not
couple separate feedlot herds (finding F-04).

| Propagation path | Feedlot evidence | Bounded? | Evidence |
|---|---|---|---|
| Within-pen (aggregate) | `advanceHerdDisease` computes `withinHerdIncidencePct` from own `withinHerdPrevalencePct`, `densityRatio` via `withinHerdContactFactor` (cap 2), `sharedWater`, and vaccination/quarantine/treated reductions | Yes, `WITHIN_HERD_INCIDENCE_CAP_PCT = 2` | `source-verified` |
| Within-pen (individual) | `advanceAnimalsSeir` exposes healthy animals from `penPressure[cohortId]`; sorted by id, addressed `herd.individual` draws | Yes, per-head cap | `source-verified` |
| Pen → pen (same herd) | A new infection seeds the first pen at 0.9 and affected pens at 0.3; clean pens keep zero pressure (`advanceHerdDetail`), so spread is pen-scoped within the herd | Yes | `source-verified` |
| Herd → neighbouring herd | `neighbourIntroductionMultiplier` adds `severity * proximity * 0.25` (proximity 1 same `premisesId`, 0.5 otherwise), seeded draw, folded into the capped `introductionMultiplier` | Yes | `source-verified` |
| Shared water | `herdSharesWaterWith` returns true only when another live herd shares `paddockId` | Yes | `source-verified` |
| Shared bunk / equipment / truck / scale | No feedlot cross-herd shared-resource exposure exists; equipment and crew affect action capacity (`HERD_CHORE_PHASE_CAP` / `herdChoreOvertimeCostCents`), not a disease-contact term | n/a | `source-verified` |
| Ration lot / feed hazard | `feedHazardHealthFactor` acts on the herd whose active `feedLot` components contain the contaminated lot; no neighbouring herd is automatically exposed | Yes | `source-verified` |
| Processing stall | One diseased/quarantined herd is refused by `livestockSaleGate` (`QUARANTINE_BLOCK`) and `cullClassForHerd` (`not_ready`); `processorDeliverySlots` shares daily head capacity across herds | Yes | `source-verified` |

## Why this is partial

- The prompt requires "one sick pen must make neighbouring cattle sick" and "shared bunk and
  water, manure and ammonia, shared crew, ration lot, scale and processing truck". For
  feedlot the only working cross-herd disease route is
  `neighbourIntroductionMultiplier` (a probability uplift on new-infection draws), not an
  exposure relationship; `advanceAnimalsSeir` is deliberately pen-isolated.
- Manure/ammonia pressure is per herd (`ammoniaPpmForHerd` reads own head and bedding); it
  does not diffuse across pens.
- A diseased pen does stall the farm's processor slot plan because `processorDeliverySlots`
  is computed from all herd heads and capacity, and the quarantined herd itself is refused.
- `withinHerdContactFactor` is capped at 2 and reads density, ranging and shared water; a
  shared-water term only activates when two herds share a `paddockId`, which feedlot pens
  do not use.

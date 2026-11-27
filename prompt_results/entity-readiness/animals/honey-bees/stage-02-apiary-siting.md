# Stage 2 — Apiary siting and housing

**Verdict: Mostly functional.** Drift, move stress and near-bloom factors are live. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Drift exposure 0.1 / health loss 5 | `apiary.json:29-30`; `src/farmbench/engine/apiary-quality.ts` (drift factors) | source-verified |
| `hiveMoveStress` −3 unplanned / −1 daylight | `src/farmbench/engine/bees.ts:372-376`, `:459-476` | source-verified |
| `apiaryBloomActive` / near-bloom factor 1.15 | `bees.ts:561-571`; `apiary.json:28` | source-verified |
| Water need via `consumeColonyWater` | `bees.ts:115-125` | source-verified |
| Siting hazards persisted | `apiary-quality.ts:675-725` (`assessHiveSiting`) | source-verified |

## Full trace

- **Public tool / exact schema.** `manage_bees action=place/plan_move/reposition` with persisted placement and stand plan.
- **Handler / engine mutation.** Placement factor and siting hazard are stored on the apiary entry; moves stamp stress and health penalties.
- **Night caller.** Apiary night tick reads placement/forage/drift.
- **State + invariants.** `placement`, `placementFactor`, `sitingHazardFactor`, `driftExposureFactor`; invariants bound factors.
- **Observation / alert.** Siting risk and forage brief published before placement; enabling tools named.
- **Ledger / NAV.** Move costs posted (`registry-livestock-bees-actions.ts:200-213`).
- **Exact source symbols.** `hiveMoveStress` `bees.ts:459`; `apiaryBloomActive` `:562`; `consumeColonyWater` `:115`; `assessHiveSiting` `apiary-quality.ts:675`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- 30-colony cap at establishment (stage 1); crowded-yard drift is a persisted factor.
- Pre-establishment siting visibility is partial: forage/stand tools disclose risk, but there is no dedicated pre-establish brief for spray adjacency — Medium friction (HB-04).

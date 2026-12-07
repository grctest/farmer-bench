# Stage 2 — Separate IDs

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | crop ids and varieties are catalog-scoped | `src/farmbench/catalog/schemas.ts#CROP_IDS:43-61` |
| Reachable | Pass | all three ids are canonical | `CROP_IDS` |
| Executed | Pass | planting/stand creation keyed by crop id | `src/farmbench/engine/phenology.ts#createCropStand` |
| Effective | Pass | flower lot prefix `FL-` is disjoint from oilseed `L-` | `src/farmbench/engine/crop-completion.ts:1538` |
| Observable/recoverable | Pass | `isFlowerCropId` rejects oilseed `sunflower` | `src/farmbench/engine/flower-contract.ts#isFlowerCropId:67-69` |
| Settled/durable | Pass | stand ids and lot ids persisted |
| Repeatable/economical | Not verifiable | variety prices estimate/low | `varieties.json:95-130` |

## Trace
- **Tool/schema:** planting/harvest/inventory tools.
- **Registration/availability:** `cut_flowers`, `sunflower_flowers`, `sunflower` all in `CROP_IDS`.
- **Handler:** stand creation and harvest completion.
- **Engine mutation:** distinct stand and lot ids.
- **Scheduler/Night caller:** scheduler maps `cut_flowers` to `flower_cutter` (`scheduler/index.ts:258`).
- **Persisted state/invariants:** lot ids validated by `assertHistoryAndGradedLots`.
- **Observation/alert:** varieties ranking.
- **Ledger/NAV:** per-lot value.
- **Source symbol:** `src/farmbench/catalog/schemas.ts#FLOWER_CROP_IDS`.

## Stage verdict
**Fully functional (source-verified).** MX-04 (named flower variety rows), MX-05 (`FL-` lot prefix), and MX-06 (`flower_cull` vs `oil_crush`) are resolved in current source; the flower ids are distinct from oilseed `sunflower`.

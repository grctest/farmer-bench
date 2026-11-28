# Stage 2 — Separate IDs — mixed flower + oilseed farmer

Verdict: **Partially functional**. Evidence: **source-verified** / **committed-artifact**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Reachable | distinct crop ids | `catalog/schemas.ts#CROP_IDS`, `#FLOWER_CROP_IDS`, `engine/varieties.ts#varietiesForCrop` | three ids: two flowers + oilseed sunflower | source-verified |
| Effective | provenance | `engine/flower-contract.ts#isFlowerLot`, `isFlowerCropId` | flower lots separated by handling class/unit | source-verified |
| Effective | lot ids | `engine/crop-completion.ts:1367` vs `:2204` | both `L-${order.id}` — no distinct namespace (MX-05) | source-verified |

## Trace

- **Exposed / reachable:** a `sunflower` block cannot stand in for a cut-flower enterprise; ids are distinct.
- **Executed / effective:** flower lots are identified by `FLOWER_HANDLING_CLASS` + `bunch` unit, not by a private id prefix.
- **Settled / durable:** separation survives NAV as generic inventory lines.
- **Repeatable:** no runtime replay.

## Gaps

- MX-05 (Low): add a flower lot-id namespace and invariant.
- AUD-01 (High): prompt premise denies the crop ids.

## Verdict rationale

Crop-id separation is solid; lot-id namespaces overlap, so separation leans on unit/handling class only.

# Stage 11 — Storage: no grain storage, residue by condition

**Stage question:** Does a cover mix stay out of grain storage (no harvest moisture, no 13–15% target, no rot rate), with residue return/decay modelled on the field, and are `safeStorageMoisture`/`mycotoxinRiskIndex`/`binMixingSpoilageShare`/`siloHeatingRisk` explicitly not applied to `cover_crop` class?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Partial | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| Cover_crop handling row has no safe-storage band | `src/farmbench/catalog/data/grain-handling.json:340-358` | source-verified | confirmed |
| `harvestToInventory` refuses cover_crop | `harvest.ts:811-816` | source-verified | confirmed |
| Residue returned on termination | `crop-operations.ts:1450-1455`; `intercropping.ts:462-466` | source-verified | confirmed |
| Residue fate helper is advisory | `soil.ts:960-970` | source-verified | advisory only |
| `advanceStoredCropQuality` forage branch | `crop-quality.ts:1218`, `:1320` | source-verified | applies only to stored lots |
| `safeStorageMoisture` generic | `drying.ts:93` | source-verified | not specifically gated off cover_crop |
| `siloHeatingRisk` generic | `storage-logistics.ts:1018` | source-verified | not specifically gated off cover_crop |
| **Forage bale stores cover_mix as hay** | `forage.ts:1114-1141` (storageQuality `handlingClass:'forage'`), `forage-constants.ts#FORAGE_STORAGE` | source-verified | **defect** |

## Full trace

Termination → residueKgHa increases on the field → next crop reads residue/weed pressure. No inventory lot on the intended path. Defect path: bale → hay inventory lot with forage storageQuality → Night `advanceStoredCropQuality` → `sell_forage`.

## Source-verified notes

- By design the cover mix never enters a grain bin: its handling row has null safe-storage bands and the harvest-intake guard refuses `cover_crop`.
- Residue on the surface is the modelled object; `residueKgHa` and `weedSeedbank` change at termination.

## Gaps

- The helpers are generic and are not explicitly short-circuited for `cover_crop`; they simply never receive a cover lot on the intended path.
- The forage bale path violates the intent by giving a cover_mix a stored hay lot (CM-HAY-H1).
- No runtime probe.

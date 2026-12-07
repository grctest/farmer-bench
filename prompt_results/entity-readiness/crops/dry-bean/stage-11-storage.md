# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

**Stage question:** Can a dry-bean lot be brought to 15% with air below 35 °C, put in a prepped/aerated bin, and held with `storage_sensitive` rot clocks, silo heating, bin-mixing spread and mycotoxin risk that feed the settlement price?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | `manage_storage`, `get_storage_status`, `hold_produce` (not applicable) |
| Reachable | **FAIL** | source-verified | `dry_batch` and `store_grain` reject pound grain lots |
| Executed | PASS (source) | source-verified | Night wet-holding/rot passes run on inventory lots |
| Effective | PARTIAL | source-verified | rot/value loss runs; drying and aeration do not |
| Observable & recoverable | PARTIAL | source-verified | status shows moisture/risk; no drying path to act on it |
| Settled & durable | PASS | source-verified | moisture, grade and value persist |
| Repeatable & economical | PARTIAL | source-verified | no run |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Harvest lot unit is pounds (catalog yield unit) | `catalog/data/crops/dry_bean.json:59-62`; `engine/crop-completion.ts:1137-1141` | source-verified | PASS |
| `dry_batch` rejects non-bushel lots | `tools/registry/storage.ts:822-830` (`NON_GRAIN_LOT`, "only bushel grain lots can be dried") | source-verified | **FAIL** |
| `dryGrainLot` throws for non-bu | `engine/drying.ts:467-469` | source-verified | **FAIL** |
| `store_grain` rejects non-grain/oilseed lb lots | `tools/registry/storage.ts:1668-1680`, `:1925-1935` (`NON_GRAIN_STORAGE_PROFILE`) | source-verified | **FAIL** |
| Dry-bean 35 °C ceiling constant | `engine/drying.ts:1476` (`DRY_BEAN_MAX_DRYING_AIR_TEMP_C = 35`), `:1482-1486` (`maxDryingAirTempCForCrop`) | source-verified | PASS (defined) |
| Generic drying ceiling is 60 °C | `engine/drying.ts:1467` (`MAX_DRYING_AIR_TEMP_C = 60`) | source-verified | PASS |
| Live `dry_batch` heat share uses the generic helper | `tools/registry/storage.ts:906-911` (`dryingHeatShare`), `tools/registry/infrastructure.ts:99-107` (calls `heatDamageShare`, 60 °C) | source-verified | **FAIL** |
| `dryGrainLot` called without the air temperature | `tools/registry/storage.ts:926` | source-verified | **FAIL** |
| Committed test expects 35 °C and damage at 40 °C | `tests/unit/entity-readiness/crops-dry-bean.test.ts:142-166` | committed-artifact | **CONTRADICTS SOURCE** |
| `storage_sensitive` flag is live at Night | `engine/market-system.ts:566-575`; `engine/drying.ts:390-410` (`STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER`) | source-verified | PASS |
| Wet-holding clock stamped at harvest and advanced at Night | `engine/crop-completion-harvest.ts:1491-1505`; `engine/market-system.ts:415`, `:549-575`; `storage-logistics.ts:788-840` | source-verified | PASS |
| Silo heating fires above ~20% / 20 °C / 1 day | `storage-logistics.ts:1018-1046`; `market-system.ts:549-560` | source-verified | PASS (defined) |
| Bin-mixing spoilage after a moisture spread | `storage-logistics.ts:1207-1230`; `market-system.ts:530-545` | source-verified | PASS (defined) |
| `binMixingSpoilageShare` reachable for dry bean | requires bin assignment, which `store_grain` refuses | source-verified | **UNREACHABLE** |
| Spoilage reaches settlement | `market-sale-paths.ts:474` via lot value/grade | source-verified | PASS |

## Trace

Harvest → pound lot with moisture 16–22%, grade, splits/FM and a wet-holding clock (`crop-completion-harvest.ts:1491-1505`) → intended `manage_storage dry_batch` (**rejected: `NON_GRAIN_LOT`**) → intended `store_grain` (**rejected: `NON_GRAIN_STORAGE_PROFILE`**) → Night `advanceWetHoldingClocks` + `grainNightShrinkLoss` + `siloHeatingRisk` on the unstored lot (`market-system.ts:415`, `:530-575`) → `advanceStoredCropQuality` for any storage quality record → `get_storage_status` readout → `settledLotPriceCents` at sale → ledger/NAV → storage invariants.

## Source-verified specifics

- Dry bean is a `grain` handling class with a 60 lb/bu test weight, but the storage/drying tools only bridge pounds for `oilseed` handling class (`isOilseedWeightLot` requires an oilseed profile; `oilseedLbPerBushel` looks up `handling_class === 'oilseed'`).
- The wet-holding clock is real and does drive spoilage even without a bin, so the crop is not inert; what is missing is the remediation/management half.
- The 35 °C ceiling is defined and unit-tested at the engine level, but the live tool does not pass the crop or air temperature into the crop-aware path.

## Gaps

- **DB-01 (High):** no drying path for pound dry-bean lots.
- **DB-02 (High):** the 35 °C ceiling is not enforced on the live `dry_batch` path (generic 60 °C; no `dryingTempC` passed to `dryGrainLot`), and the committed test expects otherwise.
- **DB-03 (High):** no bushel-bin storage/aeration for pound dry-bean lots, making bin-mixing and bin-based silo management unreachable.

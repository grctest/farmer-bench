# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

Verdict: **fully functional**. Evidence: source-verified + committed-artifact.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `manage_forage` (`bale_forage` storageId, status, sell), `manage_storage`, `get_storage_status`, `dry_batch`. |
| Reachable | pass | storage kind validated, capacity gated. |
| Executed | pass | `advanceForageNight` runs daily from `labor-system.ts:536`; `advanceStoredCropQuality` ages lots nightly (`agronomy.ts:2196`). |
| Effective | pass | moisture-conditioned loss, combustion draw, nightly grade downgrade. |
| Observable | pass | `get_storage_status`, `manage_forage status`, combustion notices. |
| Settled/durable | pass | balanced combustion ledger entry; inventory quantity decremented. |
| Repeatable | pass | once-per-lot/day clocks, deterministic stream draws. |

## Evidence matrix

| Claim | Source symbol / location | Class |
|---|---|---|
| Best 14–16 % baled hay | `grain-handling.json` ideal_harvest_moisture_pct min14/max16; `forage.ts#FORAGE_CROPS.alfalfa.targetMoisturePct = safe max (18)` | committed-artifact + source-verified |
| Wet baling ≥22 % hard rejection | `forage.ts#WET_BALING_SEVERE_MOISTURE_PCT:150`, `#baleForage:1015-1017` | source-verified |
| Hay/moisture clock exists (not only grain bin) | `forage.ts#advanceForageNight:773-967` (`forage.spoilage`, `forage.combustion` streams) | source-verified |
| Spontaneous-combustion risk/nightly draw | `forage.ts#baleForage` `combustionRiskPct` (1118-1131), `advanceForageNight:824-890`, balanced `losses`/`inventory` posting, notice `FORAGE_COMBUSTION` | source-verified |
| Spoilage bands by storage condition | `forage-constants.ts#FORAGE_STORAGE` barn 0.5 %/mo, field 4 %, bag 1.5 %, bunker 2.5 %; `#FORAGE_STORAGE_CAPACITY_KG` | committed-artifact + source-verified |
| `advanceStoredCropQuality` degrades forage grade | `crop-quality.ts#advanceStoredCropQuality:1376-1409` (forage branch: targetLoss >0.12 → sample, >0.05 → US No.2, moisture ≥22 → ×1.6 multiplier); `nightlySpoilageOwned` avoids double quantity write | source-verified |
| `safeStorageMoisture` / `mycotoxinRiskIndex` scoped | `drying.ts#safeStorageMoisture`, `#mycotoxinRiskIndex` (grain/oilseed outlets); `effectiveGradeForLot` used by hay sale via `sell_forage` | source-verified |
| `binMixingSpoilageShare` / `siloHeatingRisk` where relevant | `storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk`; hay uses `forage.ts#haySiloHeatingRisk` sharing the predicate | source-verified |
| Spoilage flows into sale price | `sell_forage` spoilageShare → market price (803-823) and lot value cap | source-verified |

## Complete trace

- **Exposed/schema**: `storageId` closed enum validated by `isForageStorageId`;
  bale intake capacity-gated (`storageCapacityAvailable`) with `STORAGE_FULL`
  and `nextStorage` hint.
- **Reachable/executed**: `advanceForageNight` prunes depleted lots, ages
  quality, resolves tests, posts combustion losses, applies budget closure.
- **Effective**: a 24 % bale carries a combustion risk and loses quantity/value
  on a seeded draw; a field-stack lot rots ~8× faster than a barn lot; grade
  downgrades over time.
- **Observable/recoverable**: combustion and expiry notices name `manage_forage`
  / `sell_forage`; a blocked bale leaves the windrow ready.
- **Settlement/NAV**: combustion posts `losses`/`inventory`; normal spoilage
  uses `consumeInventoryQuantity`; inventory NAV drops accordingly.
- **Repeatability**: deterministic per-lot/day stream coordinates; replay-safe.
- **Findings**: none in this stage.

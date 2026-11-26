# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

**Gate result:** Exposed ✓ · Reachable ✓ · Executed (partial) · Effective ✗ · Observable ✓ · Settled (partial) · Repeatable ✓ → **Not functional** for spoilage-to-price; **Partially functional** overall.

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; `lat.md/crop-operations.md#Hauling and storage`, `lat.md/crops.md#Forage enterprise` are **committed-artifact** intent. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Hay handling profile: 20–30% field moisture, 14–16% ideal, 15–18% safe, drying gate 18, severe 22 | `catalog/data/grain-handling.json:203-224`; validated by `catalog/schemas.ts` via grain-handling catalog | source-verified | Exposed |
| A hay/moisture clock exists in the forage seam: windrow cures, rain raises moisture +9 and cuts quality −6, storage spoils lots nightly | `engine/forage.ts#advanceCuring:304-333`, `#advanceForageNight:336-445` (moisture multiplier 1.6 above 22% at `:368`) | source-verified | Executed |
| `FORAGE_STORAGE` bands (barn 0.5%, field 4%, bag 1.5%, bunker 2.5% monthly loss) persist on bale lots | `engine/forage.ts#FORAGE_STORAGE:63-68`; bale `storageQuality` `:540-554` | source-verified | Effective |
| `safeStorageMoisture`, `mycotoxinRiskIndex`, `binMixingSpoilageShare`, `siloHeatingRisk` exist and are wired into grain storage/sale paths | `engine/drying.ts#safeStorageMoisture:68`, `#mycotoxinRiskIndex:565`; `engine/storage-logistics.ts#binMixingSpoilageShare:595`, `#siloHeatingRisk:441`; `engine/market-system.ts:336`; `tools/registry/markets-tool-sell-spot.ts:381-393` | source-verified | Effective (grain) |
| **`harvestQualityOverlay` stores no `storability` on alfalfa crop lots, so `advanceStoredCropQuality` skips them entirely** | `engine/crop-quality.ts#harvestQualityOverlay:439-452` (`quality:{...stored}`), `#advanceStoredCropQuality:465-511` (guard `:473-479`); caller `agronomy.ts:1363-1366` | source-verified | **Effective ✗** (ALF-08) |
| **Forage-seam hay lots do carry `storability`, so the generic path applies up to 12%/month on top of the advertised 0.5–4% forage loss** | `engine/forage.ts:540-554`; `crop-quality.ts#advanceStoredCropQuality:484-507` | source-verified (source-derived arithmetic) | **Effective ✗** (ALF-08) |
| **Spoilage does not reach the sale price: `sell_forage` uses RFV and catalog price only; crop-lot spoilage would reduce quantity/value but its grade path is skipped** | `tools/registry/markets.ts#sellForageEntry:501-512`; `market-sale-paths.ts#settledLotPriceCents:108` | source-verified | **Settled ✗** (ALF-04) |
| Wet baling at ≥22% is a salvage sale, not a hard rejection; combustion is only a `handling_notes` string | `engine/forage.ts#baleForage:461-484`; `catalog/data/grain-handling.json:223` | source-verified | **Effective ✗** (ALF-02) |

## Full trace

- **Public tool/action + schema.** `manage_forage action:'schedule'` with `storageId:'barn'|'field'|'bag'|'bunker'`, `action:'status'` (reports `moisturePct`, `rainHits`, `qualityPct`, `storageId`), `action:'test'` (RFV), `manage_storage`, `store_grain`, `sell_forage`.
- **Registration/availability predicate.** `TOOL_REGISTRY:380`; `manage_forage` available from opening state; `storageId` validated by `isForageStorageId` (`forage.ts:74`).
- **Handler.** `forageToolEntries.invoke` (`registry-work-order-forage.ts:39`); storage tools in `tools/registry/storage.ts`.
- **Engine mutation.** `baleForage` mints forage provenance lot and `hay` inventory lot with `storageQuality` (`forage.ts:496-559`); `advanceForageNight` consumes spoilage at Night; `advanceStoredCropQuality` runs in the agronomy night pass for all inventory (`agronomy.ts:1363-1366`).
- **Scheduler/Night caller.** `labor-system.ts#runNightDomainPasses:597` calls `advanceForageNight` on owner-only farms; `agronomy.ts` calls `advanceStoredCropQuality`; `market-system.ts:233` advances wet-holding clocks.
- **Persisted state and invariants.** `ForageLotRecord`, inventory `storageQuality.{cropId,storability,storageLossPct,storedYearIndex,storedDay}`, `assertForageState` (`invariants-extra.ts`), `assertStateInvariants` per tick.
- **Observation/alert.** `forageAlerts` in `manage_forage status` and observation; `get_observation` saleable-lot slice exposes `moisturePct`, `mycotoxinRiskIndex`, `projectedMoisturePct` for grain lots.
- **Ledger/NAV settlement.** Storage cost posts at bale (`forage.ts:513-520`); inventory lot value shrinks with quantity; `sell_forage` posts cash at RFV-derived price with no grade/spoilage haircut.
- **Source symbols.** `catalog/data/grain-handling.json:203-224`; `engine/forage.ts#FORAGE_STORAGE:63`, `#advanceCuring:304`, `#advanceForageNight:336`, `#baleForage:447`; `engine/crop-quality.ts#harvestQualityOverlay:439`, `#advanceStoredCropQuality:465`; `engine/agronomy.ts:1363`; `tools/registry/markets.ts#sellForageEntry:441`.

## Defects

ALF-08 (Medium), ALF-02 (High), ALF-04 (High), ALF-01 (High). A hay moisture clock exists, but it does not connect graded alfalfa lots to storage rot or to price.

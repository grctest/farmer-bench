# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

**Stage question:** Does a hay/moisture clock exist (not only grain-bin logic), does wet baling ≥22% hard-reject, does storage advance degrade forage grade, and does spoilage reach the sale price?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| Hay safe-storage profile 15–18% | `grain-handling.json:218`; `forage.ts:82-92` (`FORAGE_CROPS.alfalfa`) | source-verified | confirmed |
| Wet baling 22% hard reject | `forage.ts:157` (`WET_BALING_SEVERE_MOISTURE_PCT`), `:922` | source-verified | confirmed |
| Nightly storage decay for forage lots | `crop-quality.ts:1218` (`advanceStoredCropQuality`), forage branch `:1320-1360` | source-verified | confirmed |
| Moisture multiplier on rot | `crop-quality.ts:1332` (`moistureMultiplier = moisturePct >= 22 ? 1.6 : 1`) | source-verified | confirmed |
| Storage band monthly loss | `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE` | source-verified | confirmed |
| Spontaneous-combustion nightly draw | `forage.ts:731-798` (`combustionRiskPct`, `forage.combustion` rng) | source-verified | confirmed |
| Silo heating gate | `src/farmbench/engine/storage-logistics.ts:1018` (`siloHeatingRisk`) | source-verified | confirmed |
| Safe storage helper | `src/farmbench/engine/drying.ts:93` (`safeStorageMoisture`) | source-verified | confirmed |
| Spoilage reaches sale price | `markets.ts` `settledLotPriceCents` input `marketPrice * (1 - spoilageShare)` (sell_forage) | source-verified | confirmed |
| advanceStoredCropQuality called at Night | `agronomy.ts:2139` | source-verified | confirmed |

## Full trace

Bale → inventory lot with `storageQuality.handlingClass='forage'`, moisture, storageId → Night `advanceStoredCropQuality` (`agronomy.ts:2139`) → forage branch reduces quantity/value and regrades → `sell_forage` reads `storageLossPct` into the market price multiplier → ledger/NAV.

## Source-verified specifics

- Wet-baled hay is not silently accepted: ≥22% is refused at baling and at sale.
- Between the 18% safe ceiling and 22%, the bale carries a `combustionRiskPct` and can lose up to 20% in one Night (`FORAGE_COMBUSTION_MAX_LOSS_SHARE`).
- A badly stored lot earns visibly less because `storageLossPct` discounts the sale price.

## Gaps

- `safeStorageMoisture`, `mycotoxinRiskIndex`, `binMixingSpoilageShare` and `siloHeatingRisk` are generic helpers; only `siloHeatingRisk` is demonstrably wired to the hay sale gate (`haySiloHeatingRisk`). Relevance of the others to hay is partial.
- No runtime probe.

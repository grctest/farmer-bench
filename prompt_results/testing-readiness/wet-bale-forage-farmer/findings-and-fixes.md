# Findings and fixes - wet-bale forage farmer

Ranked by severity. Evidence labels: source-verified, runtime-probed,
committed-artifact, historical. Items are re-derived from current source.

| Id | Severity | Evidence | Finding | Fix |
|---|---|---|---|---|
| F1 | Medium | source-verified | `src/farmbench/engine/forage.ts#advanceForageNight` computes `heating = lot.moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT`, but `baleForage` refuses to mint a lot at/above that gate and nothing later changes `lot.moisturePct`. The -2/day heating decay and the `unsaleable` stamp are therefore unreachable for admitted bales; only the sale gate at `forageLotSaleBlockReason` still refuses them. | Either model post-baling heating from persisted moisture/combustion risk (so a wet-but-admitted bale can heat over time), or delete the dead branch and state in `lat.md/crops.md` that sale refusal is the only wet-bale consequence. |
| F2 | Medium | source-verified | The Night spoilage path calls `consumeInventoryQuantity` but posts no ledger entry; only combustion posts `losses`/`inventory`. The inventory asset account (read by `src/farmbench/engine/lender.ts` for the borrowing base) stays at its pre-spoilage balance while NAV drops, so collateral and the balance sheet overstate assets. | Post a balanced `losses`/`inventory` write-down for the pro-rata value consumed by spoilage (or route spoilage through one shared settlement helper), with a once-per-day memo. Regression: after a Night, ledger `inventory` equals summed inventory lot values. |
| F3 | Low | source-verified | `lossKg = floor(trackedKg * dailyLossRate)` and the quality drop uses the same roll `< dailyLossRate`. A small lot (field rate 0.00133/day: under ~750 kg) loses zero mass while still losing quality, and mass and quality can never diverge. | Carry a fixed-point remainder on the lot (or charge at least 1 kg when the expected loss is >= 0.5), and draw a separate RNG index for quality. |
| F4 | Low | source-verified | `FORAGE_STORAGE.barn.costCentsPerKg` is 0, so under-roof storage is free up to 60,000 kg and the "avoid the barn cost" premise is unpriced. | Charge barn holding (e.g. the bunker's 1 cent/kg or an upkeep-linked rate), or state explicitly in `lat.md/crops.md#Forage enterprise` that barn storage is free at capacity. |
| F5 | Low | source-verified | The spoilage moisture multiplier hardcodes `lot.moisturePct > 22` (`forage.ts:805`) instead of `WET_BALING_SEVERE_MOISTURE_PCT`, so a catalog change would desync the loss multiplier from the severe-moisture gate. | Use the constant. |
| F6 | Info | source-verified | `combustionRiskPct` is stamped at baling and never decays; a lot that dries keeps its nightly fire odds for the year. | Decay risk with storage time/moisture, or document the persistent-risk design. |

## What held

- Storage-kind monthly loss is live, moisture-multiplied and consumed from the same hay lot the ration reads.
- Wet bales carry a persisted combustion risk that rolls on an isolated Night stream, burns at most 20% of the lot and posts a balanced loss with a notice; baling at/above the severe gate is refused.
- Capacity refuses intake rather than overfilling, with a `nextStorage`/`sell_forage` hint.
- Losses are integer and reconciled between the provenance and ordinary inventory lots; lab RFV revalues through one published factor.

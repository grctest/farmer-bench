# Stage 5 - Quarantine and replacement

Goal: demonstrate the actual public recovery path - select a safe lot through `manage_livestock action=feed`, reformulate with `mix_tmr`, or mitigate stored grain with `manage_storage action=dry|aerate` - and determine whether any public lot-quarantine, hold or disposal action exists. Source-only; runtime behaviour is **not re-probed**.

## Trace

| Recovery path | Exact source | Source-verified detail |
| --- | --- | --- |
| Safe-lot feed | `registry-livestock.ts#feedLivestock` | Feed refusal is per-lot; feeding another lot rebinds `feedLot.feedLotId` and replaces `feedQuality`. Prior lot is untouched in inventory. |
| Lot hold | `manage_feed_safety` -> `src/farmbench/tools/livestock/registry-livestock-followups.ts#feedSafetyFollowup` (line 1289), `action=hold` | Sets `quarantined: true` and `hazardAssay: feedSafetyAssay(lot)`. Feed returns `FEED_HOLD`; every sale outlet returns `LOT_QUARANTINED` through `src/farmbench/engine/livestock-sale-gate.ts#lotFoodSafetyBlock` (line 170), consumed at `registry-livestock-depth.ts:320,563`, `registry-livestock-sales.ts:620` and `registry-livestock.ts:2695`. |
| Lot release | same handler, `action=release` | Sets `quarantined: false` but keeps `hazardAssay`, so a remediated lot still assays as before (FH-6). |
| Lot sample | same handler, `action=sample` | Read-only assay/quarantine read. |
| Lot dispose | same handler, `action=dispose` | Removes the lot and posts `inventory` debit / `feed` credit for `lot.valueCents` (lines 1338-1372). No cash moves, but the posting direction is inverted for a disposal (FH-8). |
| Lot replace | same handler, `action=replace` | Merges the held lot into a clean replacement, refusing a held/contaminated lot into a non-held replacement (line ~1410). |
| Reformulate | `mix_tmr` (`src/farmbench/tools/registry/inputs.ts:610`, order 51.1, phase `M/A/E`, hand-written closed schema) | Mixes hay/silage/cattle-grain/mineral lots into a `tmr-ration` lot with a persisted component list; **no** quarantine, assay or copper gate on the source lots and the mixed lot carries no `moisturePct`/`hazardAssay` (FH-3). |
| Storage mitigation | `manage_storage action=dry_batch|dry` and `action=aerate` (`src/farmbench/tools/registry/storage.ts:2340`, order 25) | `dry` routes to the dryer batch path; `aerate` -> `aerateStorage` -> `src/farmbench/engine/drying.ts#aerateGrainLot` (line 2140) which charges fan cost and lowers moisture toward equilibrium; `withAerationMetadata` persists the equilibrium. `dryGrainLot` resets the storage-loss share and the aging clock (`crop-operations` doc, line 45). |
| Structure repair | `repair_structure` / `repair_infrastructure_asset` via `failedStorageSpoilageFactor` | A failed grain bin/silo raises Night shrink up to 2x; the repair restores the factor. |

Yes - a public lot-quarantine/hold/disposal path exists: `manage_livestock action=manage_feed_safety` with `hold|release|dispose|replace|sample`. There is no separate "physical hold" beyond the persisted `quarantined` stamp; the sale and feed gates both read it.

## Evidence matrix

| Gate | Verdict | Evidence class | Exact symbol | Note |
| --- | --- | --- | --- | --- |
| Exposed | Pass | source-verified | `feedSafetyFollowup`, `manage_storage`, `mix_tmr` | All registered once. |
| Reachable | Pass | source-verified | `availableToolsForState` | Livestock domain for feed-safety and TMR; storage domain (structures exist at opening) for `manage_storage`. |
| Executed | Pass | source-verified | `feedSafetyFollowup` dispatch (`registry-livestock-followups.ts:1598`) | `manage_feed_safety` is in the follow-up handler table. |
| Effective | Partial | source-verified | `applyCopperPoisoning`/`dryGrainLot` | Hold and dispose are effective; release is incomplete (FH-6); `mix_tmr` can defeat the screening (FH-3). |
| Observable | Partial | source-verified | `get_storage_status`, `get_observation` `feedHazard.quarantinedLotIds` | Held lots are visible in observation; no hazard view for contaminated-but-unheld lots. |
| Settled | Pass | source-verified | `postLedgerEntry` (aeration fan cost, disposal, bait) | Costs reach cash. |
| Repeatable | Pass | source-verified | - | All actions are re-callable within bounds. |

## Stage verdict

**Partially functional.** A real recovery toolkit exists (hold/dispose/replace, dry/aerate, safe-lot feed), but `mix_tmr` is an unguarded laundering path and `release` cannot clear a stale assay stamp.

# Stage 5 — Quarantine and replacement

**Goal:** demonstrate the actual public recovery path: select a safe lot through
`manage_livestock action=feed`, reformulate with `mix_tmr`, or mitigate stored grain
with `manage_storage action=dry|aerate`. Determine whether any public lot-quarantine,
hold, or disposal action exists; do not invent one or treat a notice as a physical hold.

**Evidence class:** `source-verified`. No runtime probe.

## A real public hold exists

`manage_livestock action=manage_feed_safety`
(`src/farmbench/tools/livestock/registry-livestock-followups.ts#feedSafetyFollowup`,
registered in `LIVESTOCK_FOLLOWUP_ACTIONS` at line 1631; also exposed by
`feedSafetyAction` in the provider key table and the `manage_livestock` description).

Actions (same handler):

| Action | Mutation | Persisted effect |
|---|---|---|
| `sample` | none (read-only) | returns `{ assay, quarantined }` from `feedSafetyAssay` |
| `hold` | sets `lot.quarantined = true`, stamps `hazardAssay = feedSafetyAssay(lot)` | real physical hold: `feedLivestock` refuses with `FEED_HOLD` |
| `release` | sets `lot.quarantined = false` | clears the hold (no hazard re-check) |
| `dispose` | splices the lot; posts debit `losses` / credit `inventory` for `lot.valueCents` | removes the lot from inventory |
| `replace` | merges a held/contaminated lot into a same-product, same-unit replacement | merges quantity/value; refuses merging into a clean (unquarantined) replacement |

A notice is **not** a hold: `FEED_HAZARD_LOT` is advisory-only and carries no physical
flag. The physical hold is `InventoryLotState.quarantined` (`isLotQuarantined`
in `src/farmbench/engine/livestock-depth.ts`).

## Recovery paths

1. **Select a safe lot through `manage_livestock action=feed`.**
   `feedLivestock` accepts any ration-card/`isRationProduct` kg lot whose
   `quarantined !== true`; a clean lot re-stamps `feedLot.feedLotId`,
   `feedQuality.sourceId` and `feedQuality.qualityScore` from the clean lot's value, so
   the Night active-lot hazard resolves to the clean lot.
2. **Reformulate with `mix_tmr`.**
   `src/farmbench/tools/registry/inputs.ts` (`mix_tmr`, order 51.1) builds a
   `tmr-ration` lot from hay/silage/grain/mineral lots with a `tmr_mixer` wagon.
   **Defect (F4/F6):** the handler never checks `isLotQuarantined` or `feedSafetyAssay`
   on its component lots, and the new `rationLot` is written with no `hazardAssay`,
   `quarantined`, `moisturePct` or `storageQuality`. Mixing a held or contaminated lot
   therefore creates a lot that `feedSafetyAssay` reads as `safe`. The mixed lot also
   loses the component provenance that the hazard flags describe.
3. **Mitigate stored grain with `manage_storage action=dry|aerate`.**
   `manage_storage` (`src/farmbench/tools/registry/storage.ts#storageToolEntries`,
   order 25, phase `M/A/E`) dispatches `dry`/`dry_batch` → `dryBatch` → `dryGrainLot`
   (lowers `moisturePct`, clears the wet clock via `clearWetClockIfDry`) and `aerate` →
   `aerateStorage` → `aerateGrainLot` (lowers moisture toward the aeration equilibrium
   and stamps `aerationEquilibriumStamp`). Both post engine-derived fuel/electric cost
   through the ledger. `prep_bin`/`clean_bin`/`bait` maintain the structure.
4. **`manage_feed_safety dispose` cost:** there is no cash disposal fee for a feed lot;
   the loss is the inventory book value written off to `losses`.
   `dispose` also throws if `lot.valueCents` is not a positive safe integer
   (`postLedgerEntry` → `validatePostingEntries` rejects amount <= 0) instead of
   returning a structured rejection (F7).

## Residual gaps

- `mix_tmr` launders hazard/quarantine labels into the mixed lot (F4/F6).
- `feedLivestock` checks quarantine on the primary `inventoryLotId` lot only; named
  secondary `components` lots are consumed without a quarantine/assay check (F6).
- `release` clears the hold unconditionally; there is no re-assay requirement, so
  releasing a contaminated lot immediately makes it feedable again.
- The Night tick's active-lot check does not read `hazardAssay` directly (only
  moisture/spoilage/wet/copper), so a lot flagged `hazardAssay: 'contaminated'` with low
  moisture stops penalising as soon as it is no longer the active lot.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Public `hold`/`release`/`dispose`/`replace`/`sample` actions exist | `registry-livestock-followups.ts#feedSafetyFollowup` | source-verified | pass |
| `hold` makes a lot unfed (physical hold) | `registry-livestock.ts#feedLivestock` (`FEED_HOLD`) | source-verified | pass |
| Quarantined lots surface as an observation alert | `observe.ts#buildObservation` (`feedHazard.quarantinedLotIds`) | source-verified | pass |
| `mix_tmr` checks component quarantine/assay | `registry/inputs.ts` `mix_tmr` | source-verified | fail (F4/F6) |
| Secondary `components` lots quarantine-checked | `registry-livestock.ts#feedLivestock` | source-verified | fail (F6) |
| `manage_storage dry`/`aerate` reachable in `M/A/E` | `registry/storage.ts#storageToolEntries` | source-verified | pass |
| `dispose` posts balanced loss and is idempotent | `feedSafetyFollowup`; `ledger.ts#postLedgerEntry` | source-verified | pass (correct direction) |
| `dispose` structured rejection for a zero-value lot | `ledger.ts#validatePostingEntries` | source-verified | fail (F7) |

## Gate verdict

**Executed:** pass for hold/release/dispose/replace and dry/aerate.
**Effective:** partial — the recovery loop exists, but `mix_tmr` and secondary
components let a hazard label be laundered.


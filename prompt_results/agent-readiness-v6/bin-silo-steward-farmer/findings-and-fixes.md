# Findings and fixes - bin and silo steward

## BIN-01 - Medium - `move` skips the moisture/handling mixing gate that `store_grain` enforces

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/storage.ts#moveStorageLot` (`storage.ts:1861-2078`) versus `store_grain`'s `binMixingDecision` call (`storage.ts:2672-2694`); engine `src/farmbench/engine/storage-logistics.ts#transferGrainLot` (`:932-963`) checks capacity only.
- **Why:** a lot can be re-homed into a bin with a different moisture band or handling class without the documented `BIN_MOISTURE_SPREAD` / `BIN_HANDLING_CLASS_MISMATCH` rejection. The Night later prices mixing spoilage, but the two intake paths disagree about whether the action is allowed at all, and the wet-into-dry move is exactly what the gate exists to stop.
- **Fix:** in `moveStorageLot`, compute resident moistures/handling classes like `store_grain` and call `binMixingDecision` before `transferGrainLot`, returning the same codes and data.
- **Positive regression:** dry bin resident at 13%, move a 20% lot in → refused with `BIN_MOISTURE_SPREAD`, no membership change.
- **Negative regression:** move a same-moisture, same-class lot → allowed, co-storage stamps cleared, isolation cost posted once.

## BIN-02 - Medium - Paid pest bait never refreshes the `binBaited` prep multiplier

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/storage-logistics.ts#baitStoragePests` (`storage-logistics.ts:525-601`, stamp write `:572-582`) versus `#binPrepSpoilageMultiplier` (`:687-717`) and `src/farmbench/tools/registry/storage.ts:843-866` (`binBaited ?? true` readout).
- **Why:** `binBaited` is written only by `prep_bin`. The 4,000¢ `bait` action resets pests and stamps `lastPestBait*`, but the Night multiplier never reads that stamp: a freshly baited bin still prices at 0.6, and a bin whose bait is long stale still prices at 0.45 until the 180-day prep stamp expires. The already-prepped readout also reports `baited: true` when the flag is absent. This is the reproducible part of M-42-3.
- **Fix:** derive the baited branch from one fresh-bait authority (for example `pestBaitFresh(structure, clock) || structure.binBaited === true`), have `baitStoragePests` update `binBaited`, and publish both stamps in `bin_prep_status`.
- **Positive regression:** prep without bait, then run `bait` → the Night multiplier becomes 0.45 and the status shows fresh bait.
- **Negative regression:** let bait freshness lapse → the multiplier returns to 0.6, never below the prepped floor.

## BIN-03 - Low - Implementation-map documents named by the prompt are absent

- **Evidence class:** source-verified (directory listing of `lat.md/`).
- **Where:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` do not exist.
- **Fix:** restore the maps or point the prompts at the current documents.
- **Positive regression:** every `lat.md/...` path in the prompt resolves.
- **Negative regression:** removing a referenced map fails the prompt-lint check.

## BIN-04 - Low - Prep readout reports baited when the flag is absent

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/storage.ts:857` (`baited: structure.binBaited ?? true`).
- **Why:** the Night multiplier treats an absent flag as *prepped*, not baited (`storage-logistics.ts:714-716`), so the readout is more optimistic than the pricing.
- **Fix:** report `structure.binBaited ?? false` and include the effective multiplier.
- **Positive regression:** legacy bin without the flag reports `baited: false`, multiplier 0.6.
- **Negative regression:** a baited bin reports true and 0.45.

## Notes

- H-42-1 is re-checked as resolved: the aerate tool passes the rule-owned fan cost and echoes caller air/rate args (`storage.ts:1698-1741`).
- M-42-3 partially reproduces through BIN-02; the empty-bin fraction is enforced by `prep_bin` and read by the Night multiplier.
- No Critical or High finding: no money mint or state corruption was established.
- All runtime behaviour is not re-probed.

# Stage 3 — Night writer

Question: does the Night tick apply the loss once and regrade the lot, rather than emitting a
`ROOT_FROST_EXPOSURE` notice alone?

## What works

- **source-verified** `src/farmbench/engine/agronomy.ts:2202-2210` calls
  `applyRootFrostExposure` only at Night (`context.completedClock.phase === 'night'`) and writes
  the returned lots back into inventory (`withInventory`, lines 2257-2258). It is the sole
  production caller (`grep` over `src/` finds only this call site).
- **source-verified** `applyRootFrostExposure` (`src/farmbench/engine/crop-quality.ts:483-537`)
  reduces `quantity` and `valueCents` by `keep` (lines 520-521), regrades through
  `regradedRootGrade(lot.grade, previousLoss + lossPct)` (lines 522-529; ladder in
  `src/farmbench/engine/application-constraints.ts:1896-1929`), accumulates
  `storageQuality.storageLossPct` clamped to 0.95 (lines 530-533), and emits one
  `ROOT_FROST_EXPOSURE` notice per lot-night alongside the mutation (lines 508-517).
- **source-verified** The prompt's "suspected notice-only seam is resolved" claim is correct:
  the notice is emitted with the mutation, not instead of it.
- **source-verified** The Night rot writer `advanceStoredCropQuality` runs immediately before it
  (`agronomy.ts:2194-2201`) and drops zero-quantity lots only when it changed something
  (`crop-quality.ts:1629-1630`); the state invariant accepts a zero-quantity lot
  (`src/farmbench/engine/state/invariants-extra.ts:2323` rejects only `< 0`), so a frost-zeroed
  lot is valid state.
- **source-verified** `src/farmbench/engine/market-system.ts:602-611` deliberately skips root
  weight lots in the grain-shrink pass, so the agronomy Night pass (rot + frost) is the single
  root-lot decay writer rather than one of two.

## Gaps

- **source-verified (N9)** Frost and rot share one `storageLossPct` accumulator. The rot writer
  computes its shrink as `keep = (1 - targetLoss) / (1 - previousLoss)`
  (`crop-quality.ts:1510-1518, 1544-1545`), so a frost night raises `previousLoss` and pre-pays
  the storability shrink that would have happened anyway. The nominal 0.5%/degree frost loss is
  therefore partly a substitution, not an addition, and the protection payoff is understated.
- **source-verified (N10)** The notice id is `NOTICE-ROOT-FROST-${yearIndex}-${day}-${lot.id}`
  (`crop-quality.ts:509`): it carries no loss amount and a new notice is appended every charged
  night, while the message says "re-clamp or sell" even though no re-clamp action exists.
- **source-verified (F2)** Root weight lots without a `storageQuality` record are skipped
  (`crop-quality.ts:500-503`). This is reachable: `process_harvest_lot`
  (`src/farmbench/tools/registry/crop-animal-expansion.ts:103-132` →
  `src/farmbench/engine/postharvest.ts#processHarvestLot`) creates a graded lot that keeps
  `productId` and the root weight unit but **drops** `storageQuality` for every non-flower lot
  (`postharvest.ts:643-661`). Such a lot is then immune to frost and rot, and `store_root_crop`
  refuses to re-store it with `NO_ROOT_QUALITY` (`src/farmbench/tools/registry/storage.ts:2913-2924`).
- **source-verified** A frost-zeroed lot is not filtered from inventory in the same tick; it
  persists at quantity 0 until another writer removes it. Harmless for invariants, but it keeps
  a dead lot in every inventory scan and sale list.

## Fix

- Give frost its own `frostLossPct` (or a `lossComponents` record) instead of overloading
  `storageLossPct`, and have the rot writer compound from the sum while each writer remains
  idempotent. Alternatively document the `max()` semantics explicitly and stop calling the frost
  share "lost".
- Put `lossPct` and `tMinC` in the notice id/message and map the message to `manage_storage`
  (`protect_clamp`) rather than "re-clamp".
- Carry `storageQuality` (or at least a `frostSusceptible`/`handlingClass` stamp) onto graded
  post-harvest lots in `postharvest.ts#processHarvestLot`, or refuse root lots at the line with a
  structured code. Also drop zero-quantity lots at the end of `applyRootFrostExposure`.

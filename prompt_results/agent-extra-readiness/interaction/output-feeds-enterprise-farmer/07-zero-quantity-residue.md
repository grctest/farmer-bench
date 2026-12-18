# Stage 7 — Zero-quantity residue: does processing leave an unsellable zero-quantity lot that inflates inventory or blocks sales?

**Contract (docs).** `lat.md/crop-operations.md#Specialty post-harvest and
protected cultivation`: `processHarvestLot` rejects a zero-quantity raw lot and
mints a positive-quantity `*-GRADED` lot. `#Value-added processing`: output mass
never exceeds the yield ratio; a sold or disposed expired output releases its
bounded batch record without recycling the batch-id high-water mark.

**What works (source-verified).**

- `processHarvestLot` refuses `!Number.isFinite(lot.quantity) || lot.quantity <= 0`
  before any mutation (`src/farmbench/engine/postharvest.ts:516-518`) and mints
  `keptUnits > 0` after trim (604-608).
- Full consumption leaves no zero row: `rawLot = null` when
  `consumedUnits >= lot.quantity - 1e-9`, and the output lot replaces the source
  in the inventory array (postharvest.ts:662-675). Partial consumption keeps a
  positive remainder value pro rated (620-622, 665-669).
- `consumeInventoryQuantity` removes the row at `take >= lot.quantity`
  (`src/farmbench/engine/storage-logistics.ts:890-893`), so sale, digestate and
  value-added consumption never leave a zero-quantity shell.
- `processValueAddedBatch` refuses `source.quantity <= 0` and non-positive
  `outputKg` (`src/farmbench/engine/value-added-processing.ts:909, 1011-1018`),
  so a zero-mass finished good is never minted.
- Expired graded/finished lots are aged once (`advancePostharvestNight` 739-794,
  `advanceProcessingNight` 1196-1305) and removed through once-keyed disposal
  (`disposeExpiredGradedLot` 798-871, `disposeExpiredFinishedGood` 1307-1382);
  batch capacity is released without rewinding `batchSequence`.

**What is broken / missing for an agent.**

- **L4 (no explicit invariant).** Nothing in the state gate forbids a
  zero-quantity inventory row if a future writer leaves one:
  `src/farmbench/engine/state/invariants.ts:1558-1566` only adds the quantity to
  a generic non-negative check, and `invariants-extra.ts:2378-2400` validates
  graded shelf-life stamps but not `quantity > 0`. No current producer does
  create such a row, so this is a defensive gap rather than a live leak.
- A graded lot past its seven-day life remains in inventory until the agent
  disposes of it (`gradedLotSaleGate` blocks sale;
  `src/farmbench/tools/registry/value-added-processing.ts:307-323` exposes
  `dispose_expired_finished_good`). That is an intentional, sell-blocked but
  non-zero row — not a zero-residue defect — but an agent that ignores the
  expiry notice carries NAV value in an unsellable lot; the deadline wall and
  notices (`recordNightNotice`, 348-389; `observe-alerts.ts:2496-2498`) do surface
  it.

**Fix.** Add an invariant requiring positive lot quantity or an explicit
`depleted` flag (L4). Keep the existing zero-intake refusals and full-consume
row removal unchanged.

**Findings referenced:** L4 (Low). Stage 7 otherwise passes source-verified.

# Bloom breach

## Scope

`contractBloomSpray` must derive a breach from persisted state and the breach
must change the payable contract fee. Sources: `lat.md/livestock.md#Shared
apiary gates`, `lat.md/compliance-trade.md#Application label checks`,
`lat.md/tool-catalog.md#Field and animals`.

## What the docs say

- `contractBloomSpray` (`src/farmbench/engine/apiary-gates.ts:152`) is the
  bloom-spray evidence authority: a breach exists only when an `active` or
  `complete` `spray_field` order on the field was applied inside the contract's
  year/day window, checked via `lastProgressTick`/`createdTick`.
- The apiary tick derives `bloomSpray` from that evidence and
  `beekeeperFallout` (`src/farmbench/engine/apiary-quality.ts:1128`) docks the
  pollination fee (`feeDockShare 0.25`) when hives are adjacent, spraying occurs
  at bloom and no beekeeper notice was filed.
- Label checks (`src/farmbench/tools/work-order-label-checks.ts`) price a
  pollinator hazard as a violation in standard mode and only hard-block under
  `strict`; bloom-spraying is therefore reachable without the `strict` flag.

## Runtime probe (seed `1`)

State: pumpkin stand 100 ac on `F-001`, 100 colonies `B-001..B-100` bound to the
field, contract `POLL-0-F-001-67-85` (fee 7,257 c/hive, window 67–85), plus a
completed `spray_field` work order `WO-SPRAY-1` applied at day 72.

1. Direct evidence call:
   - clean → `{ bloomSpray: false }`
   - sprayed → `{ bloomSpray: true, sprayOrderId: 'WO-SPRAY-1' }`
2. Settlement with the stand **still flowering** on day 85:
   - clean `settlementCents = 725700`, `feeFactor = 1`
   - sprayed `settlementCents = 544275`, `feeFactor = 0.75`,
     `beekeeperFeeDockShare = 0.25`, `bloomSpray = true`
   → breach both recorded and paid.
3. Settlement with the stand at **`grain_fill`** on day 85 (the normal 70% GDD
   window end produced by the offer builder):
   - clean and sprayed `settlementCents = 725700`, `feeFactor = 1`,
     `beekeeperFeeDockShare = 0`
   - contract still stores `bloomSpray: true, sprayOrderId: 'WO-SPRAY-1'`
   - `deliveryBasis` text reads `bloom spray off (WO-SPRAY-1)`.

## Verdict

**Fails** the "breach changes the payable fee" requirement for the realistic
settlement timing. The breach record is written, but the fee haircut is skipped
because `bloomSpray` is recomputed at settlement from
`floweringFieldIds.has(targetFieldId)`
(`src/farmbench/engine/bees.ts:1882`), and the settlement day is the window's
70% GDD boundary where the stand is normally `grain_fill`. See
[findings-and-fixes.md](findings-and-fixes.md) F-01.

Also note the secondary `Math.max(bookingCents, ...)` floor
(`src/farmbench/engine/bees.ts:1938`): when coverage is low, a delivery fee that
already pays less than the 25% booking share masks any dock even when the field
is flowering (probe with 1 colony: 1814 c with and without the breach).

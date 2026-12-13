# Stage 4 - Dust-fire loss: does a fire truly destroy or smoke-damage grain?

## What works (source-verified)

- `recordBinEntry` applies a real consequence only to an **allowed** entry whose risk exceeds
  `BIN_DUST_FIRE_LOSS_THRESHOLD` (60): it destroys
  `BIN_DUST_FIRE_QUANTITY_LOSS_SHARE` (2%) of bushels, takes
  `BIN_DUST_FIRE_LOSS_SHARE` (10%) of lot value plus the destroyed bushels' book value, posts a
  balanced `losses`/`inventory` ledger entry, and sets the grade to `smoke_damaged`
  (`src/farmbench/engine/bin-entry.ts#recordBinEntry`).
- The entry record keeps the risk index and reasons (bounded history), and a `BIN_DUST_FIRE_LOSS`
  notice is emitted.
- Drying and aeration lower moisture and clear the wet clock, which lowers the score
  (`src/farmbench/engine/drying.ts` aeration settlement).

## What is broken or missing

- **No spontaneous dust fire.** The loss is only reachable through an agent calling `bin_entry` or
  `enter_bin` on a high-risk lot. There is no seeded Night heating -> fire event: the
  `SILO_HEATING_EVENT_PROPOSAL` in `src/farmbench/engine/storage-logistics.ts` is a proposal
  constant, not a registered event, and the existing silo-heating notice applies a shrink loss
  but never smoke-damages or fires. A hot bin left alone never burns.
- **No cooldown.** Each allowed high-risk entry re-applies the same 10% + 2% loss; repeated entries
  can consume a lot with no once-per-event guard.
- The loss is only applied when the entry is *allowed*; a denied entry has no dust-fire loss
  (correct, since no one entered) but the risk stays.

## How to fix

1. Implement the proposed `silo_heating` event (or a dust-fire event) so risk can convert to loss
   at Night without an agent choice.
2. Add a per-lot/per-day once-key or a risk reset after a fire event so one event is charged once.
3. Publish the post-event lot state in the notice (bushels lost, value lost, grade).

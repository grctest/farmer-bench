# Stage 4 - Drying recovery: does `grainGradeAfterDrying` restore grade and price?

## What the loop needs

If the lens is "storability loss regrades grain and drying should recover sale price", drying an aged lot should improve its grade (or at least its value) enough to be worth the cash and fuel.

## Source trace

`src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` (lines 2760-2778):

- `if (grade !== 'high moisture') return grade ?? null;` - every other grade passes through unchanged.
- `high moisture` -> `US No. 1` if within the crop's safe band, else US No. 2 at <=15%, US No. 3 at <=18%.

Callers: `src/farmbench/engine/drying.ts:856` (`dryGrainLot`), `src/farmbench/tools/registry/storage.ts:1312` and `:1587` (`dry_batch` full/partial), `src/farmbench/engine/automation-effects.ts:503`/`:559` (dryer automation), `src/farmbench/engine/drying.ts:2212` (aeration).

Drying also resets the aging clock and the recorded loss share: `dryGrainLot` clears `storageQuality.storageLossPct` when moisture is removed (`drying.ts:819-834`), and `dry_batch` rewrites `storedYearIndex`/`storedDay` to the drying day (`storage.ts:1325-1336`). It does **not** rewrite an aged US No. 2/3/feed/sample grade back up.

## What works

- Drying genuinely fixes `high moisture` lots: they regrade, the wet-holding clock clears (`clearWetClockIfDry`, `drying.ts:430-451`), and the price rises via the grade table.
- Drying does slow future aging by restarting the clock (paid for with cash and fuel).

## What is broken or missing

There is no grade recovery for storage-aged grain (F-17-01). A lot that aged to US No. 3 or sample stays there after drying; the agent pays the drying fee and fuel, loses dry-matter bushels, and recovers no price. If recovery is intended, the mechanic is absent; if not, the docs should say drying is only a wet-grain remedy.

## Fix

Either add a reconditioning ladder (e.g. one grade step per drying pass for lots below their moisture ceiling, bounded and once-keyed) or document explicitly that `grainGradeAfterDrying` only handles `high moisture` and that aged grades are irreversible. In both cases, surface the expected post-dry grade in `manage_storage`'s estimate.

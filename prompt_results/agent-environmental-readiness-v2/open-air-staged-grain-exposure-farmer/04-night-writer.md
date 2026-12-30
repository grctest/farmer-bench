# Stage 4 — Night writer

## Scope

Does the shrink ledger post the loss once and regrade the lot, not merely
describe it?

## What exists (source-verified)

- The Night block of `createMarketSystem` (`src/farmbench/engine/market-system.ts:570`)
  maps every grain/oilseed lot through `grainNightShrinkLoss` (line 686),
  computes `quantity = max(0, lot.quantity - loss - heatingLossBu)`, revalues the
  lot at its old unit value, ages the grade (`grainGradeAfterAging`) and writes
  the persisted `storageQuality.storageLossPct` when a storage record exists.
- `postMarketRealizedLoss(next, clock, 'storage', storageLossCents,
  'inventory')` (`market-system.ts:163`, called line 777) posts one balanced
  `losses` debit / `inventory` credit entry with memo
  `Market realized loss:storage: <yearIndex>-<day>`.
- `computeNav` (`src/farmbench/engine/scoring.ts#computeNav`) sums
  `lot.valueCents`, so the same shrink that posts the ledger debit also moves
  NAV.
- `grainGradeAfterAging` (`src/farmbench/engine/markets.ts:1205`) takes
  `cumulativeLossPct` and `nightlyShrinkShare`, adds
  `floor(cumulative × 10 + nightlyShrinkShare × 1000)` steps on
  `['US No. 1', 'US No. 2', 'US No. 3', 'feed']`, and skips the ladder when the
  lot carries a `storageQuality.storageLossPct` record.
- `ageStoredGrainGradesNight` (`market-system.ts:235`) ages lots by
  `grainGradeAfterStorageDays` (60 days for US No. 1 → US No. 2; ×1.5 for
  storage-sensitive crops).

## Runtime evidence (`runtime-probed`, seed 1)

Source: `probes/probe-night-writer.seed1.ts` / `.out`. Two 10,000 bu corn lots
staged outdoors, one with a `storageQuality` record and one without, day 210
night.

| Check | Result |
|---|---|
| Lot quantity | 10,000 → 9,974 each (26 bu each, 52 bu total) |
| Lot value | 4,500,000c → 4,488,300c each |
| Storage ledger entries after Night 1 | **1** (`POST-000002`, 23,400c = 52 bu × 450c/bu) |
| NAV before → after | 31,191,700c → 31,168,300c (drop 23,400c) |
| Sum of lot value drop | 23,400c — matches ledger and NAV to the cent |
| Grade, record-less lot | US No. 1 → **US No. 3** |
| Grade, `storageQuality` lot | US No. 1 (unchanged); `storageLossPct` → 0.0026 |
| Second Night (day 211) | one new posting (`0-211`, 23,400c); quantities → 9,948 |
| Grade after Night 2, record-less | **`feed`** |
| Replay of the same input Night | identical output, still 1 posting |
| Re-run on the *output* state with the same Night clock | 2 postings, quantity shrinks again (no once-key) |

## What works

- The writer is real settlement, not a notice: the ledger posts a balanced
  entry, the lot loses bushels and book value, NAV drops by the exact posted
  amount, and the storage record accumulates `storageLossPct`.
- Normal clock progression posts exactly one entry per day, and replay from the
  same input state is byte-deterministic.
- A lot with a `storageQuality` record is regraded against its cumulative loss,
  not by the nightly ladder.

## What is broken or missing for an AI agent

1. **The nightly regrade is wildly out of proportion for record-less lots.**
   `grainGradeAfterAging` uses `nightlyShrinkShare × 1000` as the number of
   grade steps: a 0.26% Night (26 bu on 10,000) is 2.6 → two whole grade steps,
   so one staged Night turns US No. 1 into US No. 3, and two Nights turn it into
   `feed`. A binned lot with a `storageQuality` record keeps US No. 1 for 40+
   days (the stored-aging thresholds have 60 days to US No. 2). The staged lot's
   state is not persisted on the lot, so an unstored lot can never acquire the
   record that suppresses the ladder.
2. **No once-per-night idempotency key on `postMarketRealizedLoss`.** The memo
   is day-stamped, but nothing rejects a second posting for the same
   `(yearIndex, day)`; re-running the same Night from the output state posts
   `0-210` twice and shrinks twice. Normal tick advancement hides it, but a
   rollback/retry seam would double-charge.
3. **The lost value is not revalued for the new grade at write time.** The lot
   keeps its old unit value (`valueCents` scales only with quantity); the grade
   loss only shows up on sale. That is consistent with book-value settlement,
   but it means NAV does not reflect the very large grade drop until the sale,
   and an agent cannot see the pending grade discount in the readout.

## Evidence class

- `runtime-probed` for postings, NAV parity, grades, replay and double-run
  (`probes/probe-night-writer.seed1.out`).
- `source-verified` for `grainGradeAfterAging`, `postMarketRealizedLoss` and
  `computeNav`.

## How to fix

- Replace `floor(nightlyShrinkShare × 1000)` in `grainGradeAfterAging` with a
  calibrated absolute threshold (e.g. `>= 0.02` → step) or drop the nightly
  ladder for staged lots and stamp them with a `storageQuality`-equivalent
  record so the same cumulative rule applies to both paths.
- Add a once-per-day guard to `postMarketRealizedLoss` (or stamp the settled
  ordinal on each lot) so a replayed Night cannot post `storage` losses twice.
- Publish the pending grade discount (`gradeDiscountTableCents`) on the staged
  lot readout so the economic consequence is visible before the sale.


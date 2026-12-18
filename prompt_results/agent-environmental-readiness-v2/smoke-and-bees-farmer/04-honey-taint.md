# Stage 4 - Honey taint

## What works (source-verified)

- The per-tick accrual is now day-equivalent. `settleApiaryWinterAndStorage`
  adds `smokeHoneyTaintRisk(smokeIndex, 1/4)` per phase and divides the health
  debit by four (`src/farmbench/engine/bees-winter-storage.ts` lines 90-106);
  with `PHASES_PER_DAY = 4` (`src/farmbench/core/calendar.ts` line 10) four
  ticks add exactly one day of risk.
- Storage climate advances only on Night: `advanceDay: night` is passed
  (`bees-winter-storage.ts` line 115), and `advanceHoneyStorage` echoes the
  stored values unchanged when `advanceDay === false`
  (`apiary-quality.ts` lines 353-387). `lat.md/livestock.md` line 75 documents
  this.
- `honeyGrade` forces `processing` for a residue violation or at least 25%
  smoke taint, drops A to C above 8% and A to B above 0%, and the price
  multipliers fall 1 / 0.9 / 0.72 / 0.4 (`apiary-quality.ts` lines 169-220).
- Harvest, storage and sale all read persisted taint rather than caller labels
  (`registry-apiary-harvest.ts` lines 252-289;
  `registry-livestock-sales.ts` lines 233-250, 649-650, 1550-1552).

## Gaps for an agent

- **Taint saturates and never clears.** The smoke index is uniform 0-100
  (`work-windows.ts` line 105), so it exceeds the 55 taint onset on 45% of days.
  Expected taint gain is about `4 * 0.5 * 0.45 = 0.9` points/day, which puts a
  fresh apiary at the 25% processing threshold in roughly four weeks. Nothing
  in the apiary settlement ever reduces taint except the one-shot mitigation
  (`bees-winter-storage.ts` lines 90-93); harvest does not apportion or reset
  it (`registry-apiary-harvest.ts` reads `entry.smokeTaintPct` but writes no
  reset), and settlement runs through winter with no honey present. Grade A
  becomes B on the first tainted tick, so the useful window is short even
  before the processing cliff.
- **One `clean_storage` action removes up to 50 points, not 25.**
  `manageBeesCleanStorage` subtracts `SMOKE_TAINT_MITIGATION_PCT` immediately
  *and* sets `smokeTaintMitigationPct`
  (`registry-livestock-bees-actions.ts` lines 1501-1510), which the next
  settlement subtracts again before clearing it (`bees-winter-storage.ts`
  lines 90-93; `bees.ts` lines 1537-1540). The action also charges 1,200 cents
  and succeeds at zero taint (lines 1484-1500).
- **The taint alert fires late and points nowhere.** `bees.ts` lines 896-904
  compares taint against `SMOKE_TAINT_ONSET_INDEX` (55, an index constant)
  although processing starts at 25, recommends the non-dispatched
  `manage_bees action:store`, and sets no `enablingTool`.

## Verdict

**Settlement is correct but the mechanic is unbalanced and poorly observed.**
The previous High (4x-per-day accrual) is fixed; the remaining problem is that
taint is a monotonic saturating scalar with a cheap, double-counted mitigation
and a late, misdirected alert.

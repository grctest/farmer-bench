# Stage 5 — Repeat cuts

**Verdict: fully functional.** The persisted cut counter is shared by whole-field and zoned harvest, each cut gets its own lot id and labour posting, and the final cut clears the stand.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | repeated `harvest_field` on the same stand | source-verified |
| Reachable | pass | regrowth to flowering with the annual count below the plan | source-verified |
| Executed | pass | non-final cut resets the stand to `planted`, zero GDD, quality 1, increments `cutsThisYear`; final cut clears and writes history | source-verified |
| Effective | pass | `cut_flowers` publishes four June-September cuts and a 12,000 bunch/ac ceiling; `sunflower_flowers` three July-September cuts and 5,400; per-cut labour books once per crop-year-cut key | source-verified |
| Observable | pass | cut number and remaining cuts in summary; expiry notices from `advanceFlowerEnterpriseNight` |
| Settled/durable | pass | zoned harvest mints `-cutN` lots with `cutNumber` and one history row per cut; whole-field history written once per crop year | source-verified |

## Trace

- Engine: `applyFlowerHarvestCompletion` (`crop-completion.ts`), `harvestZone` (`crop-zones.ts`), `postFlowerCutLabour` (`labor.ts`), `advanceFlowerEnterpriseNight` (`flower-enterprise.ts:980`).
- Persisted state: `cutsThisYear`, cutting window, per-zone counters, inventory lots.
- Observation: `FLOWER_EXPIRY_DEADLINE`/`FLOWER_EXPIRED` notices keyed by lot id; settlement notices keyed by year:crop:day.
- Ledger/NAV: cut wages per key (`field` or `field:zone`).
- Symbols: `flowerCutPostingKey`, `flowerCutLabourPosting`.

## Notes

The counter is the single authority across resets and the year boundary, and the zone scope in the posting key prevents two zones from deduping into one wage posting.

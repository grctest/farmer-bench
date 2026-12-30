# Gate 10 — Repeatable and economical

**Verdict: PARTIAL / not runtime-verified** (source-verified; runtime not re-probed).

A multi-year peach run is reachable without harness faults: guards fail closed, blocks persist, and the horizon alert is published before commitment. The technical chain is sound, but the economics are horizon-limited: a 1-acre peach block cannot repay establishment inside 365 days (payback 2 bearing years, first bearing at day 731+), and the `sample`-grade/overload and skipped-thinning gaps distort the modeled economics.

## Trace tuple

- **Public tool / action and schema.** All peach tools plus `get_perennial_status` / `get_perennial_profiles` pre-commitment reads.
- **Registration and availability predicate.** `perennialBlockToolEntries` (`registry/perennial-blocks.ts:140`).
- **Handler.** As gate 2/7.
- **Engine mutation.** Establish, care, harvest, sale, remove; `PERENNIAL_RUN_HORIZON_YEARS = ceil(365/365) = 1`.
- **Scheduler / Night caller.** Agronomy Night (frost injury), finance Night (structure wear).
- **Persisted state.** Everything in gates 2/5.
- **Observation / alert.** `get_perennial_status` `paybackBeyondHorizon`, `get_perennial_profiles` `noMonetizationPath: true` and `inHorizonSaleOutlet: null`, `perennial:<fieldId>:payback` alert, `perennialBlockView.bearsWithinHorizon`.
- **Recovery action.** Paid care + removal.
- **Buyer / disposal gate.** Gate 8.
- **Ledger / NAV settlement.** Gate 9.
- **Exact source symbols.** `PERENNIAL_RUN_HORIZON_YEARS`, `perennialBlockView`, `perennialPaybackAlerts`, `get_perennial_status`, `get_perennial_profiles`, `perennialBlockToolEntries`.
- **Evidence class.** source-verified (economic arithmetic) / runtime not probed.

## Economics (source-derived, 1 acre, open_center)

| Item | Value |
|---|---|
| Establishment cost | 1,500,000¢ |
| Bearing gross revenue/acre | 15,000 lb × 50¢ = 750,000¢ |
| Payback years | `ceil(1,500,000 / 750,000) = 2` |
| Whole-run horizon | 365 days (1 crop year) |
| First bearing | `yearIndex 2`, day 731 for a day-1 establishment |
| Remaining life | none encoded (perennial stand); no lifecycle cap on blocks |
| Salvage after 3 years (36 × 0.5 wear) | 100 − 18 = condition 82 → `round(1,500,000 × 82/100) = 1,230,000¢` |
| Unrecovered capital on removal | 270,000¢ (plus care costs) |

Observations:

1. **Horizon impossibility is disclosed, not hidden.** `get_perennial_status` returns `paybackBeyondHorizon: true` and a plain-language warning; `get_perennial_profiles` returns `noMonetizationPath: true`, `inHorizonSaleOutlet: null`; `perennialPaybackAlerts` emits an advisory `perennial:<fieldId>:payback` alert with `basis: 'advisory-projection'`, `settlementInput: false`.
2. **The 730-day prompt default is still one day short of peach bearing.** `age = yearIndex − establishedYearIndex + 1` with `bearingAgeYears = 3`; a 730-day run ends at `yearIndex 1` (age 2). A three-year run (≥ 731 days) or a pre-established block is needed to observe bearing, harvest and biennial behavior. (Not a bug in the engine; a horizon/verification caveat.)
3. **Care cycle economics.** Per year: prune 22,000 + thin 30,000 = 52,000¢/acre; over the 3-year juvenile period 156,000¢ before the first 666,750¢–900,000¢ harvest. Owner hours are 4/2/2/3/2 (max 12/day) so all peach actions fit in one day but compete with other owner work.
4. **Technical support vs economic viability.** Technical support is present (all tools resolve, guards fail closed, ledger balances). Economic viability in the 365-day scored run is negative by design and disclosed; in a 3-year run it is plausible but not runtime-probed.

## Repeatability checks (source)

- A second cycle after removal is blocked in the same crop year (`lastPerennialRemovalYearIndex`) and allowed next year; `fieldHistory` (≤ 4) carries the removed block's disease into the replant.
- Repeated `prune`/`thin`/`harvest`/`sell`/`remove` calls are refused with no ledger or state change (gate 9).
- `MAX_BLOCK_YIELD_HISTORY = 4` bounds history; `backfillSkippedYears` inserts missing bearing-year rows without evicting real harvests.
- `yieldHistory` `slice(-4)` on advisory records can evict a real record (F4), so a long advisory spam is not strictly bounded away from real data.

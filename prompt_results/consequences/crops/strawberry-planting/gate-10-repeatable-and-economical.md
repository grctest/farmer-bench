# Gate 10 — Repeatable and economical

**Gate:** a second season reaches a terminal state without harness faults; support cost is separate from
economic viability.
**Verdict: PASS (source-derived); not runtime-probed; biennial requires a third season.**

| Trace element | Record |
|---|---|
| Public tool/action and schema | Second-season `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block`. |
| Registration/availability predicate | Same tools; the prune season identity wraps New Year, the thin guard is per year, the harvest guard is per field-year, the lot id embeds the year. |
| Handler | `perennialBlockToolEntries` (unchanged across the boundary). |
| Engine mutation | Age becomes 2 (`0.25 + 2/1.5` → clamp 1.2), a new `FRUIT-<fieldId>-<year>` lot, history appended and trimmed at 4, structure wear continues. |
| Scheduler/Night caller | Owner hours reset at Night; monthly wear continues; frost stamps once per crop year. |
| Persisted state | All gate-5 fields survive; no reset writer exists. |
| Observation/alert | Alerts recompute for the new year (`lastThinYearIndex !== yearIndex` reopens the thin alert; the prune season check reopens the prune alert after the season). |
| Recovery action | Same paid actions. |
| Buyer/disposal gate | Same sale/disposal gates. |
| Ledger/NAV settlement | Same postings; the second lot settles once. |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`, `#harvestBlock`, `#careSeasonStartYear`; `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight`. |
| Evidence class | source-verified (no runtime execution). |

## Support result

No harness fault is visible from source on the second-season path: the block stays valid (invariant bounds hold), the prune/thin/harvest guards are year-aware, lot ids are year-unique, and history is bounded. This is not a runtime claim; no run was executed.

## Economic result (source-derived arithmetic)

One acre, `open_center`, no frost/disease, noise omitted:

| Season | Factor | Grade | Haircut value | Care cost | NAV delta |
|---|---|---|---|---|---|
| Year 1, pruned + thinned | 0.917 | US No. 1 | 706,090¢ | 30,000¢ | ≈ +676,000¢ |
| Year 1, unpruned, thinned | 0.779 | US No. 2 | 509,856¢ | 18,000¢ | ≈ +492,000¢ |
| Year 1, unpruned, no thin | 0.779 | US No. 2 | 509,856¢ | 0¢ | ≈ +510,000¢ |
| Year 1, unpruned, load 100 | 0.682 | sample | ≈ 341,000¢ (unsellable) | 0¢ | ≈ +341,000¢ on paper, −2,500¢ after disposal |
| Year 2, pruned + thinned | 1.2 (clamp) | US No. 1 | ≈ 924,000¢ | 30,000¢ | ≈ +894,000¢ |

- The second season is more valuable than the first because the age term clamps at 1.2, but it is still haircut 50% (F15).
- Thinning is economically inverted: skipping it saves 18,000¢ with no grade change (F4).
- The biennial term needs a third harvest season (day ≥ 731), outside the 730-day audit horizon; it cannot be shown repeatable here.
- Establishment from fruit alone repays 600,000¢/acre only at US No. 1 (706,090¢), not at US No. 2 (509,856¢); the structure's resale keeps NAV positive either way.

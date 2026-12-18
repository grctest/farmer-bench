# Gate 10 — Repeatable and economical (apple)

**Verdict: Partial.** The block can be cared for and eventually harvested across repeated crop years without a harness fault found in source, but it is not economical in the scored 365-day horizon and cannot even be established on the default opening; a 730-day run still cannot reach apple bearing. Support cost is reported separately from economic viability.

## Trace tuple

| Trace item | Evidence |
|---|---|
| Public tool/action and schema | The nine perennial entries [source-verified]. |
| Registration / availability predicate | `TOOL_REGISTRY`, `M/A/E` / `*` [source-verified]. |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts` 138–706 [source-verified]. |
| Engine mutation | All block actions are idempotent-guarded engine functions [source-verified]. |
| Scheduler / Night caller | Night wear and winter stamp; no auto-care [source-verified]. |
| Persisted state | Multi-year stamps and history survive rollover (gate 5). |
| Observation / alert | Yearly recurring alerts; payback alert on the block [source-verified]. |
| Recovery action | Prune/thin/harvest/sell/remove each year. |
| Buyer / disposal gate | Single fruit outlet plus paid disposal (gate 8). |
| Ledger / NAV settlement | One posting per action; no per-year reset (gate 9). |
| Exact source symbol | `#harvestBlock` (962), `#perennialBlockFactor` (1466), `PERENNIAL_PROFILES.apple` (114). |
| Evidence class | source-verified. |

## Multi-year timeline (source-derived, never probed)

With the block established in year 0:

| Year index | Block age | Bearing? | Care possible | Harvest | Notes |
|---|---|---|---|---|---|
| 0 | 1 | No | prune 350–70 (wrap), thin 100–160 | `NOT_BEARING` | establishment year; also same-day guard |
| 1 | 2 | No | yes | `NOT_BEARING` | 730-day run ends here |
| 2 | 3 | No | yes | `NOT_BEARING` | |
| 3 | 4 | Yes | yes | first harvest allowed from day 1 | ≥ 1,095 days from a day-1 establishment |

`age = yearIndex − establishedYearIndex + 1` (`harvestBlock` line 980); bearing needs
`age ≥ 4`. A day-365 establishment reaches bearing on day 1 of year 3, i.e. about 731 days
later, because the establishment year counts as a full year (finding F4) [source-verified].

## Support cost vs economic result

- **Support cost (technical):** each year's care is 2 prune hours + 2 thin hours + 3 harvest
  hours against a 12-hour daily owner cap; cash care is `960,000¢` prune + `1,280,000¢` thin on
  40 acres. These are bounded and repeatable.
- **Establishment:** `40 × 1,800,000 = 72,000,000¢` versus `10,000,000¢` opening cash and a
  `5,000,000¢` line that `establishBlock` ignores (`scenario.ts` lines 82–83, 707–728;
  `perennial-blocks.ts` line 436). No default-run path pays for a full block.
- **First bearing revenue:** at age 4 with full care and noise 1, `quality = 0.917`, grade
  US No. 1, lot value `round(40 × 20,000 × 0.917) × 45 = 33,012,000¢` before grade losses.
  With a missed prune, `23,837,400¢` at US No. 2; with a missed prune and full overload, a
  refused `sample` lot at `15,046,200¢` book.
- **Payback:** `72,000,000` establishment + four years of care (`4 × 2,240,000 = 8,960,000`)
  against ~33M per good harvest means at least three good harvests (years 4–6) before the
  holding breaks even, ignoring the 0.5 forced-liquidation structures haircut. The engine's own
  `get_perennial_status` sets `paybackBeyondHorizon: true` for a new apple block because
  `realizableValueCents − establishmentCostCents = 900,000 × 40 − 72,000,000 = −36,000,000`
  [source-verified].
- **Exit:** removal pays the worn structure resale (≈ establishment after wear), so the capital
  is recoverable only through the block structure, not through fruit, before bearing.

## Harness-fault review

No throw path was found in the apple chain for valid state: `pruneBlock`/`thinFruit`/`harvestBlock`/
`removeBlock` guard missing ids before indexing; `postLedgerEntry` never receives a zero amount
because care cost is `Math.max(1, …)` and removal skips the posting when salvage is 0
(perennial-blocks lines 1417–1436); `consumeInventoryQuantity` is called only after the lot is
found. One robustness risk remains: `sell_perennial_fruit` has no required schema argument, so a
call without a lot id returns `NO_SUCH_LOT` rather than a harness error [source-verified].

Conclusion: **technically repeatable over multi-year runs; economically not viable in the
365-day scored horizon, and not establishable in the default opening.**

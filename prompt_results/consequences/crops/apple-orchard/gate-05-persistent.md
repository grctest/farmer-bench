# Gate 5 — Persistent (apple)

**Verdict: Pass with one gap.** Care stamps, yield history, block age, structure condition/resale
and the field-level harvest/removal guards survive phase ticks, the crop-year boundary and
snapshot/replay. An unharvested bearing year has no persisted marker of its own; the skipped
marker is only backfilled during a later harvest.

## Trace tuple

| Trace item | Evidence |
|---|---|
| Public tool/action and schema | `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `remove_perennial_block`, `get_perennial_status` [source-verified]. |
| Registration / availability predicate | `TOOL_REGISTRY`; mutations `M/A/E`, reads `*` [source-verified]. |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts` lines 239–357, 358–421, 505–551, 609–706 [source-verified]. |
| Engine mutation | `#pruneBlock`/`#thinFruit` via `#applyBlockWork`; `#harvestBlock`; `#removeBlock` [source-verified]. |
| Scheduler / Night caller | `structuresWearNight` (`src/farmbench/engine/finance/structure-wear-night.ts` lines 15–53) writes structure condition monthly; the agronomy Night pass writes `frostInjuryPct` [source-verified]. |
| Persisted state | `perennialBlock` (all stamps), `field.lastPerennialHarvestYearIndex`, `field.lastPerennialRemovalYearIndex`, structure condition/resale/`fullResaleValueCents`, `yieldHistory` ≤ 4 [source-verified]. |
| Observation / alert | `perennialBlockView` reads the persisted stamps (`observe-alerts.ts` 3904–3938); `get_perennial_status` spreads the whole block including `yieldHistory` (`tools/registry/perennial-blocks.ts` lines 673–690) [source-verified]. |
| Recovery action | Prune/remove are the only stamp resets; nothing resets on rollover [source-verified]. |
| Buyer / disposal gate | Lot persists in inventory until sold or disposed [source-verified]. |
| Ledger / NAV settlement | Structure condition changes are reflected in NAV through `collectRawSums`; no rollover posting resets them [source-verified]. |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#lastPruneSeasonStartYear` (377), `#careSeasonStartYear` (366), `#boundedYieldHistory` (906), `#backfillSkippedYears` (932) [source-verified]. |
| Evidence class | source-verified. |

## Year-boundary proof (day 365 / 730, source-derived)

- **Prune stamp.** `lastPruneSeasonStartYear` is persisted explicitly (`pruneBlock` lines 552–556)
  and a wrap-around dormancy (350–70) maps days 1–70 and 350–365 to the same season through
  `careSeasonStartYear` (366–374). A prune on day 355 of year Y and one on day 10 of year Y+1 are
  the same season and the second is rejected (`lastPruneSeasonStartYear(block, profile) ===
  pruneSeasonStartYear`, line 533). After rollover the stamp is not deleted; the next season
  differs and a new prune is allowed. Legacy records without the season field are derived from
  `lastPruneYearIndex`/`lastPruneDay` (377–395).
- **Thin stamp.** `lastThinYearIndex` is compared to `clock.yearIndex` (585). At year rollover the
  old value remains, the comparison fails, and thinning is due again. No rollover code writes the
  block (grep of `perennialBlock` across `src/farmbench/engine` finds no rollover writer).
- **Yield history.** Entries carry `year`; the array is capped at 4 by `recordBlockYield`
  (`.slice(-MAX_BLOCK_YIELD_HISTORY)`, line 684) and by `boundedYieldHistory` (906–925). It is
  never cleared at rollover. `assertStateInvariants` rejects more than 4 entries
  (`src/farmbench/engine/state/invariants-extra.ts` lines 530–547).
- **Block age.** Derived from `establishedYearIndex` (line 1475 / 980 / 1552), never rewritten.
- **Structure condition/resale.** `structuresWearNight` keeps decrementing every 30th day across
  years; `condition`, `resaleValueCents` and the stamped `fullResaleValueCents` are plain state
  fields and persist in snapshots.
- **Harvest and removal guards.** `lastPerennialHarvestYearIndex` and
  `lastPerennialRemovalYearIndex` live on the field, not the block, so removing and re-establishing
  cannot reset the same-year guards (`establishBlock` lines 418–423; `harvestBlock` 977–979)
  [source-verified].

## The gap: unharvested status

A bearing year with no harvest leaves no persisted status: `recordBlockSkippedYear` (854–896)
has no caller in `src/farmbench`, and `backfillSkippedYears` (932–959) only runs inside a later
`harvestBlock` (1036–1053). At day 365 an unharvested block is simply a block whose
`yieldHistory` has no entry for the year; `perennialBlockAlerts` raises `perennial:harvest:<id>`
after `thinEndDay` (1771–1782), but the alert is recomputed, not stored. If the block is never
harvested again, the skipped marker never exists. See finding F6.

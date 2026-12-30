# Stage 4 — Dormant pruning and annual work

## Scope

Verify `pruneBlock` enforces the dormant window 350–60 and the once-per-season
`lastPruneSeasonStartYear` guard, charges `acres × pruneCostCentsPerAcre`
through `applyBlockWork`, and that an unpruned block actually suffers the
`perennialBlockFactor × 0.85` penalty at harvest rather than only emitting a
notice.

**Verdict: pass.** The window, once-per-season identity across the New Year
boundary, the paid ledger post and the harvest-time ×0.85 penalty all exist and
are wired into the real consumer. One nuance: for a juvenile year-0 block the
0.85 penalty is absorbed by the `[0.6, 1.2]` clamp; it becomes consequential at
bearing age.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Dormant window 350–60 enforced | pass | source-verified | `PERENNIAL_PROFILES.peach.dormantStartDay: 350` / `dormantEndDay: 60` (`perennial-blocks.ts:147-148`); `inWindow` (`:371-373`) used at `:523-525` → `PRECONDITION_FAILED` |
| Once-per-[dormant season] guard | pass | source-verified | `careSeasonStartYear` (`:384-393`) maps a day 350+ to the opening year and 1–60 to the prior year; `pruneBlock` `:526-533` refuses when `lastPruneSeasonStartYear(block, profile) === pruneSeasonStartYear`; persisted in `PerennialBlockState.lastPruneSeasonStartYear` (`:60-79`) |
| Charge `acres × pruneCostCentsPerAcre` through `applyBlockWork` | pass | source-verified | cost = `max(1, round(acres × 22_000))` (`:534-537`); `applyBlockWork` `:611-645` posts `labor` debit / `cash` credit once |
| Insufficient cash refused | pass | source-verified | `perennial-blocks.ts:538-540` `INSUFFICIENT_FUNDS` |
| Prune stamps the season fields | pass | source-verified | `:543-557` patches `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`; also clears a frost-injury stamp |
| Unpruned block suffers ×0.85 in the factor | pass | source-verified | `perennialBlockFactor` `:1482`: `if (lastPruneSeasonStartYear(...) !== pruneSeason) factor *= 0.85` |
| The penalty reaches settlement, not just a notice | pass | source-verified | `harvestBlock` `:1003` computes `qualityFactor = perennialBlockFactor(field, clock, seed)`; that factor sets `quantityLb` (`:1007-1015`), the `grade` threshold (`:1016-1022`), the `gradeFactor`, `unhaircutValueCents`, `lot.valueCents` and the stored yield score. For a pure block, `harvestBlock` is the only settlement consumer because there is no annual `CropStand` (`lat.md/crops.md:148`); the agronomy call site `agronomy.ts:1880` multiplies `perennialBlockFactor` for any field that does carry a stand |
| The penalty is not just an alert | pass | source-verified | `perennialBlockAlerts` only reports `prune`; the factor term is independent of alert delivery |
| Prune window is advertised on failure | pass | source-verified | `registry/perennial-blocks.ts:240-299` echoes `careWindowData` = `{expectedWindow, windowOpen, nextOpenDay}` |

## End-to-end trace

| Trace element | Value |
|---|---|
| Public tool / action | `prune_perennial_block` (order 146.7, `field_work`, phase `M/A/E`) |
| Schema | Closed hand-written `inputSchema` requiring `fieldId|field_id`, plus `dry_run` |
| Availability predicate | phase `M`/`A`/`E`; `perennialCapacityGate(state, 'prune')` (2 owner hours) |
| Handler | `registry/perennial-blocks.ts:240-299` |
| Engine mutation | `pruneBlock` → `applyBlockWork` (`perennial-blocks.ts:511-563`, `:611-645`) |
| Scheduler / Night caller | none (synchronous direct mutation) |
| Persisted state | `perennialBlock.lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`; optional `frostInjuryPct` clear; `ledger`; `finance.cashCents`; `extendedSystems.wellbeing.workedHoursToday` |
| Observation / alert | `perennial:prune:<fieldId>` alert clears once the current dormancy season is stamped; `perennialBlockView` exposes `pruneDue`, `pruneWindowOpen`, `pruneNextOpenDay`, `pruneNextOpenYearIndex` |
| Ledger / NAV settlement | one `labor` debit / `cash` credit per pass; NAV unchanged |
| Key symbols | `pruneBlock`, `applyBlockWork`, `careSeasonStartYear`, `lastPruneSeasonStartYear`, `perennialBlockAlerts` |

## Notes

- For peach, year 0 can contain two distinct dormant seasons: days 1–60
  (season `yearIndex − 1`) and days 350–365 (season `yearIndex`). The once-per-
  season guard therefore allows one prune in each, which is the intended
  meaning of "season", not a double-charge within one season.
- The ×0.85 term is real in a bearing year: base `0.25 + 3 / 4.5 = 0.917`;
  unpruned → 0.779 → grade US No. 2; pruned → 0.889–0.917 → US No. 1.

## Evidence classes

- source-verified: every row above.
- runtime-probed: none.
- committed-artifact: `tests/unit/engine/perennial-blocks.test.ts`; not re-run.

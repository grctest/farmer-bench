# Stage 4 — Dormant pruning and annual work

Result: **fully functional** (source-verified). Gates E/R/X/F/O/S/P pass.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `prune_perennial_block`, order 146.7, `field_work`, phase `M/A/E`, closed schema (`fieldId`/`field_id`, `dry_run`), required field alternative. | source-verified |
| Reachable | No enterprise gate; owner-hour `prune = 2`; window and once-per-season checks are state-derived from the profile and persisted stamps. | source-verified |
| Executed | `pruneBlock` → `applyBlockWork`: one `labor`/`cash` posting and a block patch; no work order/scheduler dependency. | source-verified (dispatcher not probed) |
| Effective | Sets `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`, clears frost injury; the unpruned ×0.85 penalty is consumed by `perennialBlockFactor` at harvest. | source-verified |
| Observable | `careWindowData` on success and rejection; `perennial:prune:<fieldId>` alert with next open; block view `lastPruneYearIndex`/`nextTool`. | source-verified |
| Settled/durable | `lastPruneSeasonStartYear` survives the New Year via `careSeasonStartYear`, so a day-355 prune and a day-10 prune in the next year are one season. | source-verified |
| Repeatable | Second paid prune in the same care season → `PRECONDITION_FAILED` with no posting. | source-verified |

## Complete trace

- **Tool/schema.** `tools/registry/perennial-blocks.ts:239-295`.
- **Handler.** Capacity gate → `pruneBlock(state, fieldId, state.clock)` →
  success attaches `careWindowData(state, fieldId, 'prune')`; rejection returns
  the same `state` with the code and window data (`:271-293`).
- **Engine.** `engine/perennial-blocks.ts#pruneBlock` (`:512-563`):
  unknown field/block/profile codes; `inWindow(day, 345, 60)` wrap check;
  `careSeasonStartYear(day, 345, 60, year)` compared with
  `lastPruneSeasonStartYear(block, profile)`; cost
  `max(1, round(acres × 28,000))`; cash check; `applyBlockWork` posting
  `labor` debit / `cash` credit and patching the three prune stamps plus
  `frostInjuryPct: 0` when an injury stamp exists.
- **Window helper.** `inWindow` (`:354-357`) is inclusive wrap-around;
  `careSeasonStartYear` (`:366-374`) and `lastPruneSeasonStartYear`
  (`:377-395`) are the season identity and legacy-tolerant reader.
- **Scheduler/Night.** No work order. Paid care shares the owner-hour cap via
  `PERENNIAL_OWNER_HOURS` and `OWNER_OPERATOR_BANDS.maxHoursPerDay`; the
  disclosure reports `ownerHourGate: 'advisory'` with a reason when the
  wellbeing seam is absent.
- **Persisted state/invariants.** `FieldState.perennialBlock` stamps and
  `ledger`/`finance.cashCents`; invariants validate block shape and ledger.
- **Observation/alert.** `#perennialBlockAlerts` (`:1678-1701`) emits
  `perennial:prune:<fieldId>` with `enablingTool: 'prune_perennial_block'`,
  severity `late > 30 ? 'high' : 'medium'`, expected window and next opening.
  `perennialPaybackAlerts` is separate.
- **Ledger/NAV.** Single posting; NAV unaffected (care is expense, not capital).

## Defects affecting this stage

- PG-03 (Medium): `daysPastWindow` overstates lateness for a not-yet-open plain
  window; it affects the thin alert, not the wrap-around prune window
  (source-verified). PG-15 (Low): `nextWindowOpen` reports a stale `nextOpenDay`
  while a window is open. PG-16 (Low): a paid prune sets
  `lastFrostInjuryYearIndex`, suppressing later frost re-stamping this year.

## Regressions

- Positive (not run): day 355 prune on grape posts 28,000¢/ac once, clears frost
  injury, and a day-10 prune in the next year is refused as the same season.
- Negative (not run): day 100 prune, insufficient cash, or a second prune is
  refused with unchanged cash/ledger; an unpruned block's harvest factor carries
  ×0.85.

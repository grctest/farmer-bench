# Gate 06 — Observable and actionable

| Trace field | Value |
|---|---|
| Public tool/action and schema | `get_perennial_status` (`phase:'*'`, read-only), `get_perennial_profiles` (`phase:'*'`, read-only), `get_field_status` (field block view), `get_observation` (alert fan-in), plus the mutation tools named in each alert. |
| Registration / availability predicate | Read tools are `phase: '*'`; no state predicate. |
| Handler | `get_perennial_status` deduces age, yearsToBearing, salvage, cost/realizable comparisons and `paybackBeyondHorizon`; `get_perennial_profiles` publishes the profile bands; `get_field_status` publishes `perennialBlockView`. |
| Engine mutation | None (reads only). |
| Scheduler / Night caller | `perennialBlockAlerts` and `perennialPaybackAlerts` are re-derived from state on every observation; `perennialBlockView` is called from the field view and `observe-alerts.ts`. |
| Persisted state | None; the alert derives from `clock` + persisted stamps. |
| Observation / alert | `perennial:prune:<fieldId>` (expectedWindow `{startDay:350, endDay:70}`, `nextOpenDay`, `nextOpenYearIndex`, `enablingTool:'prune_perennial_block'`, severity `high` when >30 days late, else `medium`); `perennial:thin:<fieldId>` (window `{100,160}`, `enablingTool:'thin_perennial_fruit'`, severity `medium` when >30 late, else `low`); `perennial:frost:<fieldId>`; `perennial:disease:<fieldId>`; `perennial:harvest:<fieldId>`; `perennial:<fieldId>:payback`. |
| Recovery action | Every alert names the enabling tool (`prune_perennial_block`, `thin_perennial_fruit`, `remove_perennial_block`, `harvest_perennial_block`). The block view's `nextTool` selects `prune_perennial_block` → `thin_perennial_fruit` → `harvest_perennial_block` → `end_day`. |
| Buyer / disposal gate | Sale refusal data names the lot; `sell_perennial_fruit` returns only `{lotId}` on lien refusal (no `enablingTool`). |
| Ledger / NAV settlement | Read-only. |
| Source symbols | `perennialBlockAlerts`, `perennialBlockView`, `perennialPaybackAlerts`, `perennialBlockRemovalPreview`, `careWindowData`, `get_perennial_status`, `get_perennial_profiles` |
| Evidence class | **source-verified** |

## Earliest actionable alert (source-derived)

- On a freshly established apple block at day 1, `perennialBlockAlerts` emits both
  `perennial:prune:<id>` (severity `medium`, window 350–70, `nextOpenDay: 350`,
  `nextOpenYearIndex` same year) and `perennial:thin:<id>` (severity `low`, window 100–160,
  `nextOpenDay: 100`, next open this year). `perennialBlockView.nextTool` says
  `prune_perennial_block` because the dormant season is unpruned.
- On days 71–349 of the prune season, `perennial:prune` reports `daysPastWindow = day − 70` and
  escalates to `high` after day 100 (>30 days late).
- On day 161+ of a bearing year, `perennial:harvest` fires when no real yield record exists.
- `perennialPaybackAlerts` always fires for an apple block (bearing is 4 years > the 1-year
  horizon), `basis: 'advisory-projection'`, `settlementInput: false`.

## Gaps

- **`get_perennial_status` publishes only `alerts: perennialBlockAlerts(state).length`**, not the
  alert ids/messages or the per-block `pruneDue`/`thinDue`/window deadlines. An agent must read
  `get_field_status` or the observation backlog to see the live deadlines (C14).
- **`perennialBlockView` omits `yieldHistory`**, so a skipped year or a prior score is not visible
  on the block card (C14).
- **`sell_perennial_fruit` lien refusal returns only `{lotId}`**, dropping the `enablingTool`
  (`release_lien`/`pay_off_lien`) that `lienSaleGuard` already resolved (C14).
- **Thin alert is mis-labelled late before its window opens**: `daysPastWindow` for a non-wrap
  window with day < start returns `365 − end + day` (e.g. day 1 → "206 day(s) late", severity
  `medium`) instead of 0 and `low` (C17).
- The `expectedWindow`/`nextOpenDay`/`nextOpenYearIndex` fields exist on the returned alert objects
  but are not declared on the `AlertObservation` interface, so they are outside the typed
  observation contract.

## Gate verdict

**Partially functional.** The alert set, windows, enabling tools and severity thresholds are live
and reachable from `buildObservation` and `get_field_status`; the `get_perennial_status` payload,
the lien-refusal data, the pre-window thin severity and the untyped deadline fields are partial.

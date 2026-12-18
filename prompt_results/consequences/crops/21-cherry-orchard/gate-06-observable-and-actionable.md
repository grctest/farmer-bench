# Gate 6 — Observable and actionable

**Verdict: Partially functional.** Status, block view, alerts and observation disclose actionable
care, ids, windows, severity, deadlines and enabling tools. Two disclosure gaps remain: the
status tool omits an explicit `noMonetizationPath` flag required by the audit spec, and
`nextWindowOpen` reports a stale opening while a window is already open.

| Trace field | Current source |
|---|---|
| Public tool / action | `get_perennial_status`, `get_perennial_profiles` (`phase:'*'`, `readOnly:true`), `get_field_status`, `get_observation`. |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` lines 553–706; `observability.ts#observabilityToolEntries` line 582; `observe.ts#observeToolEntries`. |
| Engine mutation | None (read-only projections); `perennialBlockAlerts`, `perennialBlockView`, `perennialPaybackAlerts`, `buildObservation`. |
| Scheduler / Night caller | Observation rebuilt per dispatcher round (`lat.md/tools.md`, committed-artifact). |
| Persisted state read | Block stamps, `yieldHistory`, structure resale, `wellbeing.workedHoursToday`, `PERENNIAL_RUN_HORIZON_YEARS`. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` (line 4013), `observe-views.ts` block projection (lines 3903–3930), `observe-views.ts#perennialBlockAlerts` join (line 5049). |
| Recovery | Alerts name `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `remove_perennial_block`; block view names `nextTool`. |
| Buyer / disposal gate | `get_perennial_status` reports `salvageValueCents`, `realizableValueCents`, `establishmentCostCents`, `paybackBeyondHorizon` and `warning`. |
| Ledger / NAV | Advisory values are labelled `advisory-projection`, `settlementInput:false`; alerts feed no settlement. |
| Evidence class | **source-verified**; no runtime probe. |

### Earliest actionable alerts (source-verified)

- `perennial:prune:<fieldId>` — emitted when `lastPruneSeasonStartYear(block,profile) ≠ careSeasonStartYear(day,355,65,yearIndex)`. `expectedWindow {startDay:355, endDay:65}`, `enablingTool:'prune_perennial_block'`, severity `late > 30 ? 'high' : 'medium'` with `late = daysPastWindow(day,355,65)` (`perennialBlockAlerts` lines 1678–1701).
- `perennial:thin:<fieldId>` — emitted when `lastThinYearIndex ≠ yearIndex`. `expectedWindow {105,165}`, `enablingTool:'thin_perennial_fruit'`, severity `late > 30 ? 'medium' : 'low'` (lines 1702–1717).
- `perennial:harvest:<fieldId>` — for a bearing block with no real record after day 165, severity `medium`, `enablingTool:'harvest_perennial_block'` (lines 1761–1782).
- `perennial:frost:<fieldId>` / `perennial:disease:<fieldId>` — emitted only when a persisted stamp exists (`frostInjuryPct > 0` / `diseasePressurePct > 0`); enabling tools `prune_perennial_block` / `remove_perennial_block` (lines 1718–1760).

### Horizon disclosure

- `get_perennial_profiles` computes `noMonetizationPath: bearingAgeYears > 1` and
  `inHorizonSaleOutlet: bearingAgeYears <= 1 ? 'sell_perennial_fruit' : null` for every profile,
  including cherry (registry lines 589–591).
- `get_perennial_status` computes `yearsToBearing`, `paybackBeyondHorizon`, a per-block `warning`
  and a top-level `horizonWarning` (registry lines 669–702). It does **not** emit an explicit
  `noMonetizationPath` field. The audit spec (section 6) requires both fields on status. (Finding F-16.)
- `perennialBlockView` reports `horizonYears = PERENNIAL_RUN_HORIZON_YEARS = 1` and
  `bearsWithinHorizon = yearsToBearing <= 1` (lines 1556–1557, 110). A 730-day run still reports
  one year. (Finding F-11.)

### Disclosure defects

- `nextWindowOpen(day,start,end,yearIndex)` always returns `nextOpenDay: startDay` even when the
  window is open; a day-360 prune alert therefore says the next opening is day 355 rather than
  "open now". `careWindowData` in the tool handler does better (`nextOpenDay: open ? null : startDay`),
  so the two surfaces disagree. (Finding F-12.)
- `perennialPaybackAlerts` realizable value ignores the training-system yield factor while
  establishment cost applies the cost factor (`observe-alerts.ts#...` lines 1129–1131 vs
  `#perennialBlockValueCents`), so a pergola block is compared at 1.0× yield / 1.18× cost. (Finding F-15.)
- Disease alerts never appear because no live writer sets disease pressure. (Finding F-02.)

### Positive / negative regression pair

- **Positive:** a block with no prune on day 400 yields `perennial:prune:F-001` with severity `high`, `expectedWindow {355,65}`, a 45-day-late message, `enablingTool:'prune_perennial_block'`; `get_perennial_status` reports `paybackBeyondHorizon:true` and the horizon warning; `get_perennial_profiles` reports `noMonetizationPath:true` for cherry.
- **Negative:** a block pruned in the current season and thinned this year emits no prune/thin alerts; a clean block emits no frost/disease alerts; all advisory projections carry `settlementInput:false` and never enter settlement.

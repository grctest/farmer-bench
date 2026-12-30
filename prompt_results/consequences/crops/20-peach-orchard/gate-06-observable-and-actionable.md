# Gate 6 — Observable and actionable

**Verdict: PARTIAL** (source-verified; runtime not re-probed).

The block is observable through `get_perennial_status`, `get_perennial_profiles`, `get_field_status` (`perennialBlockView`) and `buildObservation`, and overdue care raises actionable alerts with `enablingTool`. Three defects soften it: the alert's `nextOpenDay` is stale while a window is open (F6), the provisional frost hardiness is never disclosed (F11), and an unharvested bearing year is only surfaced from day 151 with no penalty.

## Trace tuple

- **Public tool / action and schema.** `get_perennial_status` (`perennialBlockToolEntries` order 150.8, read-only, phase `*`), `get_perennial_profiles` (150.85, read-only, `*`), `get_field_status` (`perennialBlock` + `perennialQualityFactor`), plus the `buildObservation` payload.
- **Registration and availability predicate.** Always available (read-only, `*`).
- **Handler.** `get_perennial_status` maps each block to `{fieldId, ...block, trainingSystemYieldFactor, trainingSystemCostFactor, yearsToBearing, salvageValueCents, realizableValueCents, establishmentCostCents, costVsRealizableValue, realizableValueMinusEstablishmentCostCents, paybackBeyondHorizon, warning?}` plus `alerts: perennialBlockAlerts(state).length` and `horizonWarning`.
- **Engine mutation.** None (read-only).
- **Scheduler / Night caller.** None.
- **Persisted state.** Reads `perennialBlock`, `structures`, `yieldHistory`, stamps.
- **Observation / alert.** `perennialBlockAlerts` (`perennial-blocks.ts:1872`) emits:
  - `perennial:prune:<fieldId>` — severity `high` if late > 30 days else `medium`; `expectedWindow {startDay: 350, endDay: 60}`, `nextOpenDay`, `nextOpenYearIndex`, `enablingTool: prune_perennial_block`.
  - `perennial:thin:<fieldId>` — severity `medium` if late > 30 else `low`; `expectedWindow {90, 150}`, `enablingTool: thin_perennial_fruit`.
  - `perennial:frost:<fieldId>` — `prune_perennial_block` or removal.
  - `perennial:disease:<fieldId>` — `remove_perennial_block`.
  - `perennial:harvest:<fieldId>` — only when bearing age, no real harvest, and `day > thinEndDay` (151); `enablingTool: harvest_perennial_block`.
  - Fan-in: `observe-views.ts:7612`. Per-field block view in `observe-alerts.ts:4372` includes `pruneDue`, `thinDue`, next days, `enablingTool: nextTool`.
  - `perennialPaybackAlerts` (`observe-alerts.ts:1344`) emits `perennial:<fieldId>:payback` with `basis: advisory-projection`, `settlementInput: false`.
- **Recovery action.** Alerts name the exact tool; `perennialBlockView.nextTool` picks prune/thin/harvest/`end_day`.
- **Buyer / disposal gate.** Refusal codes carry `enablingTool` (pay_off_lien / release_lien for liens; disposal path for refused lots).
- **Ledger / NAV settlement.** None.
- **Exact source symbols.** `perennialBlockAlerts`, `perennialBlockView`, `nextWindowOpen`, `daysPastWindow`, `perennialPaybackAlerts`, `buildObservation`, `perennialBlockToolEntries`.
- **Evidence class.** source-verified.

## What the agent can see before loss

| Need | Surfaced? | Detail |
|---|---|---|
| Overdue prune, window, tool | yes | `perennial:prune:<fieldId>`, `expectedWindow {350,60}`, late-day count, severity |
| Overdue thin, window, tool | yes | `perennial:thin:<fieldId>`, `expectedWindow {90,150}` |
| Crop load vs target | yes | `perennialBlockView.cropLoadPct` / `targetCropLoadPct` |
| Bearing date | yes | `yearsToBearing`, `bearingYearIndex`, `nextHarvestYearIndex`, `bearsWithinHorizon`, `paybackBeyondHorizon` |
| Pre-commitment horizon warning | yes | `get_perennial_status.warning` ("Not bearing for N more year(s)…") + `horizonWarning` |
| Unharvested bearing year | partial | `perennial:harvest` only after day 150; no alert during the thin window |
| Frost injury | yes | `perennial:frost:<fieldId>` + `frostInjuryPct` |
| Provisional frost hardiness | **no** | `frostHardinessIsProvisional` has zero callers; block view has no hardiness field (F11) |
| Correct next opening while window open | **no** | `nextOpenDay` points to a past window start (F6) |
| Disease accrual | n/a | no writer, so only seeded disease appears |

## Defects

- **F6 — `nextOpenDay` is wrong while a care window is open.** `perennialBlockAlerts` always calls `nextWindowOpen` without `inWindow`; inside days 90–150 it reports `nextOpenDay: 90` (past) and inside 350–365 it reports `350` (past), whereas `perennialBlockView` correctly returns `null` while open (`perennialBlockView` `pruneNextOpenDay`/`thinNextOpenDay`). Fix: mirror the view (`null` or current day when open).
- **F11 — provisional disclosure missing.** `FROST_HARDINESS_PROVISIONAL_CROP_IDS` is used only as a gate inside `blockWinterInjuryPctForCold`; the harvest frost refusal (`FROST_BEFORE_COMPLETION`) reports `qualityRisk` and `warnings` but not that peach's −2 °C entry is a provisional estimate, and `frostHardinessIsProvisional` (`water-rights.ts:1268`) is never called.
- **F13 — `nextTool` can recommend a closed-window prune.** `perennialBlockView.nextTool` returns `prune_perennial_block` whenever `pruneDue`, even when the dormant window is closed (e.g. day 200 of a block's establishment year → the "current" season started before establishment). The named tool then returns `PRECONDITION_FAILED`.

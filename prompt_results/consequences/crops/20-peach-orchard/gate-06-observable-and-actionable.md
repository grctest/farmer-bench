# Gate 6 — Observable and actionable

**Verdict: Partially functional.** Alerts, windows, ids and enabling tools are published
through both read tools and the observation fan-in, with one resolved finding and four
open observability defects.

## Published observations (source-verified)

| Surface | Content | Source |
|---|---|---|
| `perennialBlockAlerts(state)` | `perennial:prune:<fieldId>`, `perennial:thin:<fieldId>`, `perennial:frost:<fieldId>`, `perennial:disease:<fieldId>`, `perennial:harvest:<fieldId>`; each with `message`, `severity`, `expectedWindow`, `nextOpenDay`, `nextOpenYearIndex`, `enablingTool` | `perennial-blocks.ts:1648-1785` |
| `get_perennial_status` | Per block: full block record, `yearsToBearing`, `salvageValueCents`, `realizableValueCents`, `establishmentCostCents`, `costVsRealizableValue`, `realizableValueMinusEstablishmentCostCents`, `paybackBeyondHorizon`, warning text; top-level `alerts` count and `horizonWarning` | `tools/registry/perennial-blocks.ts:612-705` |
| `get_perennial_profiles` | Per profile: bearing age, care windows, costs, yield/price, `noMonetizationPath` (`peach: true`), `inHorizonSaleOutlet: null`, training factors, owner-hour gate disclosure | `tools/registry/perennial-blocks.ts:555-608` |
| `get_field_status` | `perennialBlock` view (age, yearsToBearing, load, target, health, disease, last prune/thin, `nextTool`, `nextHarvestYearIndex`, `bearsWithinHorizon`, `horizonYears`) and `perennialQualityFactor` | `tools/registry/observability.ts:498,578-587`; `perennial-blocks.ts:1524-1602` |
| Observation fan-in | `perennialBlockAlerts` and `perennialPaybackAlerts` included in `AlertObservation[]` | `observe-views.ts:5049-5050`; `buildObservation` at `observe.ts:4013` |

## Alert detail and deadlines

- Prune: window 350–60 wrap; `late = daysPastWindow`; severity `high` when `late > 30`,
  else `medium`; `enablingTool: 'prune_perennial_block'` (`:1678-1701`).
- Thin: window 90–150; severity `medium` when `late > 30`, else `low`;
  `enablingTool: 'thin_perennial_fruit'` (`:1702-1717`).
- Frost: severity `high` when injury ≥ 50; `enablingTool: 'prune_perennial_block'`
  (`:1718-1740`).
- Disease: severity `high` when pressure ≥ 50; `enablingTool: 'remove_perennial_block'`
  (`:1742-1760`) — but cannot fire in play (P4).
- Harvest: bearing age and no real record and `day > thinEndDay (150)`;
  `enablingTool: 'harvest_perennial_block'` (`:1761-1782`).
- `careWindowData` on prune/thin successes and rejections adds `expectedWindow`,
  `windowOpen`, `nextOpenDay` (`tools/registry/perennial-blocks.ts:109-134`).

## Resolved since prior audit

**P20 (payback alert names no enabling tool) — RESOLVED.** `perennialPaybackAlerts`
(`observe-alerts.ts:1112-1143`) ends with `finalizeAlert(noticeEnablingTool(alert))`;
`noticeEnablingTool` forwards through `salesAlertEnablingTool`, which returns
`get_perennial_status` for every id starting with `perennial:`
(`observe-alerts.ts:4587-4592`), and `finalizeAlert` validates and attaches the
registered tool reference (`:4652-4672`). Implementing symbols:
`noticeEnablingTool`, `salesAlertEnablingTool`, `finalizeAlert`.

## Open observability defects

1. **P5 (High)** — harvest alert requires `day > 150`, and `perennialBlockView.nextTool`
   checks `lastThinYearIndex !== yearIndex` before bearing harvest without testing
   whether the thin window is open (`perennial-blocks.ts:1591-1595`). At
   `yearIndex 2, day 1` of a 3-year block: no harvest alert, `nextTool =
   'thin_perennial_fruit'` although days 90–150 have not opened. `nextHarvestYearIndex`
   is correct (2) but is a year, not an actionable day.
2. **P11 (Medium)** — `daysPastWindow` non-wrap branch returns `365 − end + day` when
   `day < start` (`:1621-1627`); on day 1 the thin alert claims 216 days late.
3. **P19 (Low)** — `nextWindowOpen` always returns `startDay` (`:1634-1645`), so an
   alert inside an open wrap window still reports "next open 350".
4. **P17 (Low)** — `get_perennial_status` publishes `alerts: perennialBlockAlerts(state).length`
   only (`:698`); per-alert rows are available only through observation/`get_field_status`.

## first actionable alert

For a block entering its bearing year with a missed prune: at day 1 the first alert is
`perennial:prune:<fieldId>` (severity medium/high by lateness) with
`expectedWindow {350,60}`, `nextOpenDay 350`, `enablingTool prune_perennial_block`.
The harvest alert appears only after day 150 (P5), i.e. not at the first actionable
moment for the ~27,000,000¢ lot.

**Technical support:** partially functional. **Economic:** the juvenile-block
warning (`bearsWithinHorizon = false`, `noMonetizationPath = true`) prevents a fake
in-year sale, but the bearing-year harvest hint is mistimed.

# Gate 6 — Observable and actionable (cherry)

Verdict: **Pass with Low-severity disclosure defects.** Overdue prune/thin, frost, disease and
harvest alerts carry ids, windows and enabling tools, and the horizon warning is honest. Evidence:
source-verified; no runtime probe.

Run identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365/730 days.
Runtime **not re-probed**.

## Trace tuple

| Required item | Cherry block evidence |
|---|---|
| Public tool/action and schema | `get_perennial_status` (`*`, read-only, no args), `get_perennial_profiles` (`*`), `get_field_status` (fieldId) |
| Registration/availability predicate | `perennialBlockToolEntries` (`tools/registry/perennial-blocks.ts:138`), entries 150.8 (status) and 150.85 (profiles); no gate |
| Handler | status 619-704; profiles 562-606 |
| Engine mutation | none (read-only) |
| Scheduler/Night caller | none; observation fan-in `observe-views.ts:5049-5050` |
| Persisted state | reads `perennialBlock`, structure resale, clock |
| Observation/alert | `perennialBlockView` (`perennial-blocks.ts:1524-1602`); `perennialBlockAlerts` 1648-1785; `perennialPaybackAlerts` (`observe-alerts.ts:1112-1143`); field record block view (`observe-alerts.ts:3904-3929`) |
| Recovery action | alert `enablingTool`: `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `remove_perennial_block`, and `get_perennial_status` for the payback alert (`observe-alerts.ts:4591`) |
| Buyer/disposal gate | none at read time |
| Ledger/NAV settlement | none (read) |
| Exact source symbol | `perennialBlockAlerts`, `perennialBlockView`, `get_perennial_status` |
| Evidence class | source-verified |

## Alert inventory (cherry)

| Alert id | Fires when | Severity | Window / next open | Enabling tool |
|---|---|---|---|---|
| `perennial:prune:<fieldId>` | prune missing for the current care season | high when >30 days late, else medium (`:1689-1700`) | `expectedWindow {355,65}`, `nextOpenDay`, `nextOpenYearIndex` | `prune_perennial_block` |
| `perennial:thin:<fieldId>` | `lastThinYearIndex !== yearIndex` | medium when >30 days late, else low (`:1702-1716`) | `{105,165}` | `thin_perennial_fruit` |
| `perennial:frost:<fieldId>` | `frostInjuryPct > 0` | high at ≥50, else medium (`:1720-1740`) | dormant window | `prune_perennial_block` |
| `perennial:disease:<fieldId>` | `diseasePressurePct > 0` | high at ≥50, else medium (`:1745-1759`) | `{1,365}` | `remove_perennial_block` |
| `perennial:harvest:<fieldId>` | bearing age, no real harvest, day > thinEndDay (165) | medium (`:1761-1782`) | `{165,365}` | `harvest_perennial_block` |
| `perennial:<fieldId>:payback` | always for cherry (never payback) | medium before bearing, low after (`observe-alerts.ts:1132-1140`) | advisory projection, `settlementInput: false` | `get_perennial_status` |

Plus `perennialBlockView` publishes `ageYears`, `yearsToBearing`, `cropLoadPct`/target,
`standHealthPct`, `diseasePressurePct`, prune/thin years, `nextTool`, `nextHarvestYearIndex`,
`horizonYears: 1`, `bearsWithinHorizon`; `get_perennial_status` adds `salvageValueCents`,
`realizableValueCents`, `establishmentCostCents`, `costVsRealizableValue`,
`realizableValueMinusEstablishmentCostCents`, `paybackBeyondHorizon`, a warning, and an aggregate
`horizonWarning`; `get_perennial_profiles` publishes `noMonetizationPath: bearingAgeYears > 1` and
`inHorizonSaleOutlet: null` for cherry (`tools/registry/perennial-blocks.ts:589-591`).

## Defects

- `nextWindowOpen` (`:1634-1645`) returns `nextOpenDay = startDay` and `nextOpenYearIndex = yearIndex`
  even while the window is open, so a day-360 prune alert says the next opening is day 355 of the
  current year (finding C12).
- `PERENNIAL_RUN_HORIZON_YEARS` is a one-crop-year constant (`:110`), so a 730-day run still says
  "run horizon 1 year(s)" and `bearsWithinHorizon` is computed against 1 year (finding C11).
- Thin lateness caps at medium while prune lateness reaches high; a missed thin at >30 days is only
  medium (`:1711`).
- The disease alert has no reachable producer (C2); the harvest alert starts only after day 165 even
  though harvest is legal any day of a bearing year.
- For cherry the horizon warning is correct (`bearsWithinHorizon: false`, `paybackBeyondHorizon:
  true`), so no fake in-horizon monetisation is advertised.

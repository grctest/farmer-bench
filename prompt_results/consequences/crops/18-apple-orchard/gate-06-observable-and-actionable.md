# Gate 06 — Observable and actionable

**Verdict: Partial.** Alerts disclose id, window, lateness, next opening and enabling tool before
harvest, and block views expose age/load/next tool. Four disclosure defects remain (F15): the block
view omits `yieldHistory`/training/chill; `get_perennial_status` returns only an alert count;
`nextWindowOpen` reports the window start instead of null while a wrap window is open; and the thin
alert ignores `inWindow`. The lien sale refusal omits its enabling tool.

## Required trace tuple

| Field | Value |
|---|---|
| Public tool / action / schema | `get_perennial_status` (readOnly, phase `*`), `get_perennial_profiles` (readOnly, phase `*`), `get_field_status` (observability domain), `get_observation` / `buildObservation` via observation. |
| Registration / availability predicate | `readOnly: true` entries survive phase gating in every window; `get_field_status` order 1.5; no domain prerequisite. |
| Handler | `get_perennial_status` maps blocks with `yearsToBearing`, salvage vs establishment and `perennialBlockAlerts(state).length`; `get_field_status` spreads `perennialBlockView` and `perennialQualityFactorForField` into each field row. |
| Engine mutation | none (read-only). |
| Scheduler / Night caller | no mutation; `buildObservation` is rebuilt each provider round (`lat.md/tools.md#Observations`). |
| Persisted state | read from persisted block/structure/history only. |
| Observation / alert | `perennialBlockAlerts` (`perennial-blocks.ts:1648–1785`), `perennialPaybackAlerts` (`observe-alerts.ts:1112`), `observe-views.ts:5049`, `observe.ts:4483`. |
| Recovery action | each alert names `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `remove_perennial_block` or `pay_off_lien`. |
| Buyer / disposal gate | none for reads. |
| Ledger / NAV settlement | none. |
| Exact source symbol | `perennialBlockAlerts`, `perennialBlockView`, `nextWindowOpen`, `daysPastWindow`, `ownerHourGateDisclosure`, `buildObservationContext`/`buildObservationTail`. |
| Evidence class | source-verified; `lat.md` implementation-map docs as corroboration only. |

## Alert inventory (source-derived)

| Alert id | Condition | Severity | Window / next open | Enabling tool |
|---|---|---|---|---|
| `perennial:prune:<fieldId>` | `lastPruneSeasonStartYear ≠ current care season` | `high` if `daysPastWindow > 30`, else `medium` | `expectedWindow {350,70}`; `nextWindowOpen` derived | `prune_perennial_block` |
| `perennial:thin:<fieldId>` | `lastThinYearIndex ≠ yearIndex` | `medium` if late >30 else `low` | `{100,160}`; alert fires even before day 100 (F15) | `thin_perennial_fruit` |
| `perennial:frost:<fieldId>` | `frostInjuryPct > 0` | `high` if ≥50 else `medium` | dormant window; `prune_perennial_block` | `prune_perennial_block` |
| `perennial:disease:<fieldId>` | `diseasePressurePct > 0` | `high` if ≥50 else `medium` | `{1,365}`, `nextOpenDay = today` | `remove_perennial_block` |
| `perennial:harvest:<fieldId>` | bearing age and no real record and `day > thinEndDay` | `medium` | `{160,365}` | `harvest_perennial_block` |
| `perennial:<fieldId>:payback` | block exists and (not bearing or realizable ≤ establishment) | `medium`/`low`, `basis:'advisory-projection'` | constant 1-year horizon (F5) | resolved via `noticeEnablingTool` |

Earliest actionable prune alert appears as soon as the current care season has no matching prune
stamp; `message` includes the `N day(s) late` suffix after the window closes and the
`expectedWindow` + `nextOpenDay` always accompany it. This is before the harvest loss at settlement,
so the alert is timely.

## Disclosure gaps

- `perennialBlockView` returns cropId, ageYears, yearsToBearing, horizonYears, bearsWithinHorizon,
  cropLoadPct, targetCropLoadPct, standHealthPct, diseasePressurePct, prune/thin stamps, `nextTool`,
  `nextHarvestYearIndex` — **no `yieldHistory`, `trainingSystem`, `chillHours`**.
- `get_perennial_status` publishes `alerts: perennialBlockAlerts(state).length` — a count, not rows;
  no alert ids or deadlines are listed (F15).
- `nextWindowOpen` returns `{nextOpenDay: startDay}` even when a wrap window is currently open; the
  correct in-window value is the current day or null (F15).
- `sellPerennialFruitLot` lien refusal returns only `{ok:false, code:'SALE_REQUIRES_LIEN_RELEASE'}`;
  no `enablingTool`, unlike `removeBlock` which returns `pay_off_lien` (F15).

Positive regression: a prune-less bearing block on day 200 returns `perennial:prune:F-001` with
severity `high` (late >30), `expectedWindow {350,70}`, `enablingTool:'prune_perennial_block'`,
before any harvest. Negative regression: a block pruned in the current care season emits no prune
alert; `get_perennial_profiles` marks apple `noMonetizationPath: true` and
`inHorizonSaleOutlet: null`, preventing a fake in-year sale plan (P3).

# Gate 6 — Observable and actionable

**Verdict: PARTIAL (source-verified).** Care windows, overdue care, frost,
disease, unharvested status and payback are disclosed through live read tools and
`buildObservation` before irreversible loss, with enabling tools and deadlines.
The provisional issue is disclosed pre-commitment but the 50% haircut and the
haircut-adjusted value are not (F8), and the payback alert uses the unhaircut
realizable figure.

## Trace tuple

| Field | Trace |
|---|---|
| Public tool/action and schema | `get_perennial_status` (150.8, `*`), `get_perennial_profiles` (150.85, `*`), `get_field_status` (observability group), `get_observation`/`buildObservation` |
| Registration/availability predicate | both perennial reads are `phase:'*'`, `readOnly:true`; `get_field_status` includes `perennialBlock` and `perennialQualityFactor` only when `perennialBlockView(state, field)` is defined |
| Handler | `get_perennial_status` maps blocks and calls `perennialBlockAlerts(state).length`; `get_perennial_profiles` maps `PERENNIAL_PROFILES` with care windows, `realizableValueCentsPerAcre`, `inHorizonSaleOutlet`, `noMonetizationPath` and the `provisional` object; `ownerHourGateDisclosure` reports enforced/advisory |
| Engine mutation | none (read-only) |
| Scheduler/Night caller | `buildObservation` rebuilds the view per round; `observe-views.ts#...:5049` spreads `perennialBlockAlerts(state)` and `perennialPaybackAlerts(state)` into the alert list |
| Persisted state | read from block stamps, structure resale, clock and profiles |
| Observation/alert | `perennial:prune:<fieldId>`, `perennial:thin:<fieldId>`, `perennial:frost:<fieldId>`, `perennial:disease:<fieldId>`, `perennial:harvest:<fieldId>`, `perennial:<fieldId>:payback` |
| Recovery action | alert `enablingTool` = `prune_perennial_block` / `thin_perennial_fruit` / `harvest_perennial_block` / `remove_perennial_block`; harvest result publishes `saleRedirect: ['sell_perennial_fruit']` |
| Buyer/disposal gate | `sell_perennial_fruit` is named as the in-horizon outlet for strawberry |
| Ledger/NAV settlement | read-only; NAV reported in status breakdown and observation |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts`, `#perennialBlockView`, `#perennialQualityFactorForField`, `#nextWindowOpen`, `#daysPastWindow`; `src/farmbench/tools/registry/perennial-blocks.ts#get_perennial_status`, `#get_perennial_profiles`, `#careWindowData`, `#ownerHourGateDisclosure`; `src/farmbench/engine/observe-views.ts` line 5049; `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts`; `src/farmbench/engine/observe.ts#buildObservation`. |
| Evidence class | source-verified (engine/registry), committed-artifact for `lat.md/tools.md#Observations`. |

## Earliest actionable alerts (source-verified)

| Alert | Trigger | expectedWindow | nextOpenDay / nextOpenYearIndex | enablingTool | Severity |
|---|---|---|---|---|---|
| `perennial:prune:<fieldId>` | `lastPruneSeasonStartYear` ≠ current care season | `{340,60}` | `startDay=340`; year index advances only for a fully-passed plain window | `prune_perennial_block` | `high` if `late > 30` days, else `medium` |
| `perennial:thin:<fieldId>` | `lastThinYearIndex !== yearIndex` | `{90,150}` | `startDay=90`, next-year only when fully passed | `thin_perennial_fruit` | `medium` if `late > 30`, else `low` |
| `perennial:frost:<fieldId>` | `frostInjuryPct > 0` | prune window | next prune opening | `prune_perennial_block` | `high` if injury ≥50, else `medium` |
| `perennial:disease:<fieldId>` | `diseasePressurePct > 0` | `{1,365}` | current day | `remove_perennial_block` | `high` if ≥50, else `medium` |
| `perennial:harvest:<fieldId>` | bearing age, no real record, `day > 150` | `{150,365}` | 150, this year | `harvest_perennial_block` | `medium` |
| `perennial:<fieldId>:payback` | not bearing within horizon or realizable ≤ establishment | n/a (advisory) | n/a | resolved by `noticeEnablingTool` | `medium`/`low` |

`perennialBlockView` additionally publishes `ageYears`, `yearsToBearing`,
`bearsWithinHorizon`, `horizonYears`, `cropLoadPct`, `targetCropLoadPct`,
`standHealthPct`, `diseasePressurePct`, `lastPruneYearIndex`, `lastThinYearIndex`,
`nextTool` and `nextHarvestYearIndex`.

## Provisional disclosure gap (F8)

`get_perennial_profiles` attaches `provisional: FAST_BEARING_PERENNIAL_PROVISIONAL`
(issue `perennial-bearing-unverified`, limitation text and constant id) to the
strawberry row, and sets `inHorizonSaleOutlet: 'sell_perennial_fruit'` and
`noMonetizationPath: false`. However `realizableValueCentsPerAcre` is the raw
`yield × price = 1,540,000¢` with no `provisionalHaircutPct` and no
haircut-adjusted value; `perennialPaybackAlerts` uses the same unhaircut
`realizableCents`. Pre-commitment payback is therefore overstated by 2×. The
haircut becomes visible only in `harvestBlock` data and the lot/sale result.

`FAST_BEARING_PERENNIAL_PROVISIONAL.limitation` does not state that the haircut
applies to every season (F15), and the `get_perennial_profiles` disclosure does
not include it.

## Paired regressions

- **Positive:** an agent that calls `get_perennial_profiles` before
  establishment sees the provisional issue, the one-year bearing gate and the
  correct outlet; an unpruned block at day 200 yields a `perennial:prune:<id>`
  alert naming `prune_perennial_block` with a 340–60 window; `buildObservation`
  includes both perennial alert families.
- **Negative:** a clean, pruned, thinned, harvested block emits no care alerts;
  non-provisional profiles carry no `provisional` field; a liened structure
  removal refusal names `pay_off_lien`/`release_lien` via `lienSaleGuard`.

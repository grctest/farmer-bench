# Gate 6 — Observable and actionable

**Verdict: Partial (source-verified).** The observation surface discloses the block, care delays, frost injury, disease and unharvested years with an enabling tool — but the thin alert mis-reports pre-window lateness (F-05), and a direct disposal action is missing for refused lots (F-01).

## Surfaces

| Surface | What it publishes | Anchor |
|---|---|---|
| `get_perennial_profiles` (phase `*`) | per profile: bearing age, care windows, establishment, yield, price, `inHorizonSaleOutlet`, `trainingSystems`, and `provisional: FAST_BEARING_PERENNIAL_PROVISIONAL` for strawberry | `tools/registry/perennial-blocks.ts` |
| `get_perennial_status` (phase `*`) | `blocks[]` (spread of block + `yearsToBearing`, `salvageValueCents`, realizable vs establishment cost, `paybackBeyondHorizon`, warning), `alerts: length`, `horizonWarning` | same |
| `perennialBlockView` (in `get_field_status` and field observation) | cropId, age, yearsToBearing, bearingYearIndex, cropLoad/target, training factors, chillRequired/accumulated, bearing, netBookValue, structureValue, provisional fields, standHealthPct, diseasePressurePct, frostInjuryPct, prune/thin windows + `pruneDue`/`thinDue` + nextOpen, `nextTool`, removal preview | `perennial-blocks.ts#perennialBlockView`; `observe-alerts.ts:4372`; `observability.ts:611` |
| Observation alerts | `perennialBlockAlerts` fan into `alertFanIn`: `perennial:prune:<field>`, `perennial:thin:<field>`, `perennial:frost:<field>`, `perennial:disease:<field>`, `perennial:harvest:<field>`, plus `perennialPaybackAlerts` | `observe-views.ts:7612`; `observe-alerts.ts:1344` |
| Care rejections | `careWindowData` returns `expectedWindow`, `windowOpen`, `nextOpenDay` on prune/thin rejection | `tools/registry/perennial-blocks.ts#careWindowData` |

## Alert content and severity

- Prune alert: `perennial:prune:<fieldId>`, message names crop, field, window, days late; severity `high` when late > 30 else `medium`; `enablingTool: 'prune_perennial_block'`.
- Thin alert: `perennial:thin:<fieldId>`, severity `medium` when late > 30 else `low`; `enablingTool: 'thin_perennial_fruit'`.
- Frost alert: `perennial:frost:<fieldId>`, severity `high` when injury ≥ 50 else `medium`; `enablingTool: 'prune_perennial_block'`; message names recovery and removal.
- Disease alert: `perennial:disease:<fieldId>`, severity `high` when ≥ 50 else `medium`; `enablingTool: 'remove_perennial_block'`.
- Harvest alert: `perennial:harvest:<fieldId>` after `profile.thinEndDay` when bearing age and no real record; severity `medium`; `enablingTool: 'harvest_perennial_block'`.
- `perennialBlockView.nextTool` picks `prune_perennial_block` → `thin_perennial_fruit` → `harvest_perennial_block` → `end_day`.

## Gaps

- **F-05:** `daysPastWindow` returns `365 - end + day` before a non-wrap window opens, so the thin alert says e.g. “216 day(s) late” on day 1 and gets `medium` severity. The `nextOpenDay` field is right (90); the message and severity contradict it.
- **F-01:** a refused-grade sale returns `QUALITY_REFUSED` with no `enablingTool`; the only disposal paths are the refusal branches inside `donate`/`sell_direct`/`sell_product` rather than a dedicated disclosed tool.
- **F-02/F-03:** disease and skipped-year alerts exist but their producers do not run, so the alert can only reflect state that never changes (disease) or is stamped late (skipped).

**Evidence:** source-verified.

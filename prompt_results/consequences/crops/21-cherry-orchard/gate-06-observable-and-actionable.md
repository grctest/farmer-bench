# Gate 6 — Observable and actionable

Verdict: **PASS with gaps (source-verified; runtime not re-probed)**. Overdue care, harvest gaps, frost injury, disease (when present) and the payback/horizon warning are published in `perennialBlockAlerts`, `perennialBlockView`, `get_perennial_status`, `get_perennial_profiles` and `buildObservation`. Two gaps: `nextTool` can name a tool that will reject outside the care window; `get_perennial_status` does not publish `noMonetizationPath` per block.

## Trace tuple

| Element | Source-verified value |
|---|---|
| Public tool/action + schema | `get_observation`, `get_perennial_status`, `get_perennial_profiles`, `get_field_status`; alert payloads include `id`, `severity`, `expectedWindow`, `nextOpenDay`, `nextOpenYearIndex`, `enablingTool`. |
| Registration/availability | Reads are `phase:'*'`, `readOnly:true`; no state gate. |
| Handler | `perennialBlockAlerts`, `perennialBlockView`, `perennialPaybackAlerts`, `buildObservationTail`, `get_perennial_status`, `get_perennial_profiles`. |
| Engine mutation | None (projection over persisted state). |
| Scheduler/Night caller | `buildObservation` per round; alerts are not night-only and re-derive from current state. |
| Persisted state | Reads `perennialBlock`, structure, field harvest/removal stamps, `fieldHistory`. |
| Observation/alert | `perennial:prune/thin/frost/disease/harvest:<fieldId>` + `perennial:<fieldId>:payback`; `perennialBlock` projection. |
| Recovery action | Alert `enablingTool` names the paid tool (`prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `remove_perennial_block`). |
| Buyer/disposal gate | `sell_perennial_fruit` refusal codes are surfaced through result data; alerts name removal/recovery. |
| Ledger/NAV settlement | None; observation is advisory and `settlementInput:false` where overlaid. |
| Exact source symbols | `perennialBlockAlerts`, `perennialBlockView`, `perennialPaybackAlerts`, `buildObservationTail`, `buildObservation`, `get_perennial_status`, `get_perennial_profiles`, `careWindowData`. |
| Evidence class | source-verified. |

## Alert contract (source-verified)

From `perennialBlockAlerts` (`src/farmbench/engine/perennial-blocks.ts:1872-2008`), except where noted:

| Alert id | Trigger | severity | expectedWindow | nextOpenDay / nextOpenYearIndex | enablingTool |
|---|---|---|---|---|---|
| `perennial:prune:<fieldId>` | current dormant season not pruned | `high` if `daysPastWindow > 30`, else `medium` | `{startDay:355, endDay:65}` | computed by `nextWindowOpen` | `prune_perennial_block` |
| `perennial:thin:<fieldId>` | `lastThinYearIndex !== yearIndex` | `medium` if late >30, else `low` | `{startDay:105, endDay:165}` | computed by `nextWindowOpen` | `thin_perennial_fruit` |
| `perennial:frost:<fieldId>` | `frostInjuryPct > 0` | `high` if ≥50, else `medium` | dormancy window | computed | `prune_perennial_block` |
| `perennial:disease:<fieldId>` | `diseasePressurePct > 0` | `high` if ≥50, else `medium` | `{1,365}` | today | `remove_perennial_block` |
| `perennial:harvest:<fieldId>` | bearing age and no real harvest record and `day > 165` | `medium` | `{165,365}` | `165` | `harvest_perennial_block` |
| `perennial:<fieldId>:payback` | `yearsToBearing > 0` or realizable ≤ establishment | `medium` / `low` | n/a | n/a | via `finalizeAlert(noticeEnablingTool(alert))` |

- `perennial:prune`/`thin`/`frost` messages include the window and `late` days (`perennial-blocks.ts:1900-1960`).
- `perennialBlockAlerts` is spread into the observation tail at `src/farmbench/engine/observe-views.ts:7612`, inside `buildObservationTail`, which `buildObservation` calls (`src/farmbench/engine/observe.ts:5519`); `perennialPaybackAlerts` also appears as a dedicated observation slice (`observe.ts:6270`).
- `get_perennial_status` returns `blocks`, `alerts: perennialBlockAlerts(state).length`, and `horizonWarning` when any block's `paybackBeyondHorizon` is true (`registry/perennial-blocks.ts:639-731`).
- `get_field_status` publishes `perennialBlock: perennialBlockView(...)` and `perennialQualityFactor` (`registry/observability.ts:611-618`); `observe-alerts.ts:4372-4440` publishes the block projection including `prune`, `thin`, `frost`, `harvest` and `nextTool`.

## `perennialBlockView` disclosure checklist

`perennialBlockView` (`perennial-blocks.ts:1523-1789`) publishes: `ageYears`, `yearsToBearing`, `bearing`, `bearingYearIndex`, `nextHarvestYearIndex`, `horizonYears`, `bearsWithinHorizon`, `cropLoadPct`, `targetCropLoadPct`, `trainingSystem`, `trainingSystemYieldFactor`, `chillRequiredHours`, `chillAccumulatedHours`, `netBookValueCents`, `structureValueCents`, `standHealthPct`, `diseasePressurePct`, `frostInjuryPct`, `lastPruneYearIndex`, `lastThinYearIndex`, prune/thin window and next-open fields, `pruneDue`, `thinDue`, `establishmentCostCentsPerAcre`, `bearingGrossRevenueCentsPerAcre`, `paybackYears`, `paybackBeyondHorizon`, `removal` (removal preview), `nextTool`.

- **Horizon honesty**: for 1 acre cherry, `paybackYears = ceil(2,000,000/900,000) = 3`, `horizonYears = 1`, `paybackBeyondHorizon = true`; `bearsWithinHorizon = false` (yearsToBearing 4 > 1); `nextHarvestYearIndex = establishedYearIndex + 4`.
- `get_perennial_profiles` publishes `noMonetizationPath: true`, `inHorizonSaleOutlet: null`, and the full cost/yield/price bands for cherry (`registry/perennial-blocks.ts:582-636`). `get_crop_guide` also exposes `noMonetizationPath` (`registry/observability.ts:2143`).
- **Gap (F4)**: `get_perennial_status` block rows do not carry `noMonetizationPath`; the prompt's explicit requirement that the status read publish it is met only by the profile/guide reads.

## Earliest actionable disclosure before irreversible loss

- A block established on day 100 with an unpruned prior season shows the prune alert immediately (window closed, `late > 30`, `high`) with the next opening day, and the payback alert immediately. A juvenile block shows `bearsWithinHorizon:false` and `paybackBeyondHorizon:true` before any capital is committed (`get_perennial_status` / `get_perennial_profiles`), so P3 (avoid a juvenile block) is actionable pre-commitment.
- Missed harvest: the `perennial:harvest` alert appears after day 165 and names the harvest tool, but there is no alert that warns *before* the thin window closes; it is therefore not an "early warning" before the harvest season, only during it.
- **Gap (F5)**: `nextTool` in `perennialBlockView` chooses `prune_perennial_block` whenever the season stamp is missing even if `pruneWindowOpen === false`, and `thin_perennial_fruit` whenever the year's stamp is missing even if `thinWindowOpen === false`. The tool handler then rejects `PRECONDITION_FAILED`; the view separately publishes `pruneNextOpenDay`/`thinNextOpenDay`, so the information is present but the primary action hint can be a dead end.

## Gate verdict

**Pass with gaps.** Observation is timely and discloses ids, windows, severity and enabling tools; `nextTool` and the missing `noMonetizationPath` field on `get_perennial_status` weaken actionability (F4/F5).

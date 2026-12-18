# Gate 06 — Observable and actionable

Verdict: **Partial** (alerts and status disclose windows, ids, enabling tools and severity; `nextTool` can name an out-of-window tool; payback alert has no enabling tool; status exposes only an alert count).

Evidence: source-verified (no probe).

## Trace tuple

| Field | Value |
|---|---|
| Public tools | `get_perennial_status` (registry 150.8, `readOnly:true`, phase `*`), `get_perennial_profiles` (150.85, `readOnly:true`, phase `*`), `get_field_status`/field observation (`observability.ts:578-582`). |
| Handler | `tools/registry/perennial-blocks.ts:619-705` (status) and 562-607 (profiles); `perennialBlockAlerts` called at 698. |
| Engine symbols | `#perennialBlockAlerts:1648-1785`, `#perennialBlockView:1524-1602`, `#perennialQualityFactorForField:1611-1618`, `buildObservation` fan-in (`observe-views.ts:5049`), `observe-alerts.ts:3904`. |
| Persisted state read | Care stamps, `cropLoadPct`, `diseasePressurePct`, `frostInjuryPct`, `yieldHistory`, `lastPerennialHarvestYearIndex`, structures. |
| Observation / alert | prune/thin/frost/disease/harvest alerts with `expectedWindow`, `nextOpenDay/Year`, `enablingTool`, severity. |
| Recovery / buyer / disposal | Alerts name `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `remove_perennial_block`. |
| Ledger / NAV | `get_perennial_status` reports `salvageValueCents`, `costVsRealizableValue`, `realizableValueMinusEstablishmentCostCents`, `paybackBeyondHorizon` (638-689). |
| Evidence class | source-verified. |

## Disclosure detail

- **Prune alert** (`perennial-blocks.ts:1678-1701`): id `perennial:prune:<fieldId>`, message names crop id, field id and window days 345–60; `severity = late > 30 ? 'high' : 'medium'` (1695); `nextOpenDay` from `nextWindowOpen` (1634-1645); `enablingTool 'prune_perennial_block'`. Fires before the window closes (as soon as the season start passes), so it is actionable.
- **Thin alert** (1702-1717): id `perennial:thin:<fieldId>`, window 110–170, `severity = late > 30 ? 'medium' : 'low'`, enabling `thin_perennial_fruit`.
- **Frost alert** (1718-1741): id `perennial:frost:<fieldId>`, message states injury %, `severity high` at ≥50%, enabling `prune_perennial_block` (paid recovery).
- **Disease alert** (1742-1760): id `perennial:disease:<fieldId>`, enabling `remove_perennial_block`; **unreachable in a fresh run** because no live writer stamps disease.
- **Harvest alert** (1761-1782): id `perennial:harvest:<fieldId>`, fires for a bearing block with no real harvest after day 170, `severity medium`, enabling `harvest_perennial_block`. This is the first disclosure that a skipped bearing year will be backfilled as history.
- **Status** (`get_perennial_status`): `yearsToBearing`, training factors, salvage/realizable/establishment values, `paybackBeyondHorizon` and a permanent warning for grape (`realizable 640,000¢/acre < establishment 2,200,000¢/acre`). `get_perennial_profiles` discloses `noMonetizationPath:true`, `inHorizonSaleOutlet:null` for grape, and the owner-hour gate state.
- **`perennialBlockView`** discloses `ageYears`, `yearsToBearing`, `horizonYears = 1`, `bearsWithinHorizon = false` for a new grape block, `nextHarvestYearIndex = establishedYear + 2`, crop load vs target and `nextTool` (1582-1600).

## Actionability gaps

- **`nextTool` can name a guaranteed-reject tool.** `perennialBlockView:1582-1595` returns `prune_perennial_block` whenever the last-prune season differs, without checking `inWindow(day,345,60)`. On day 100 the prune tool returns `PRECONDITION_FAILED` (`pruneBlock:524-526`). Same for the thin branch (day outside 110–170). Fix: gate each branch with `inWindow(day,start,end)` and otherwise return `end_day` or a wait hint (finding F12).
- **Seed mismatch in the readout.** `perennialQualityFactorForField` defaults to `seed='farmbench'` (1611-1618) and observability calls it without the session seed (`observability.ts:578-582`), while `harvestBlock` uses `context.seed` (`registry:395-400`). Displayed factor can differ by up to 3% noise (finding F17).
- **Payback alert has no `enablingTool`** and status returns only `alerts: perennialBlockAlerts(state).length` (registry:698), hiding ids/windows/severities (finding F16). The payback condition is permanent for grape, so it is noise unless reframed as a multi-year payback.
- **Juvenile blocks are pushed into paid care.** Prune/thin alerts fire from year 0 while `harvestBlock` cannot succeed until age 3, so early care has no settlement effect (finding F13).

## Regressions

- **Positive:** in a bearing year, day 350, unpruned block → `perennial:prune:<fieldId>` with severity `medium`/`high`, window 345–60, enabling `prune_perennial_block`; calling that tool → `OK` and the alert clears on the next observation.
- **Negative:** day 100 unpruned block → `perennialBlockView.nextTool === 'prune_perennial_block'` but `prune_perennial_block` → `PRECONDITION_FAILED` (fix: wait hint); a juvenile block shows `bearsWithinHorizon:false` and `get_perennial_status.paybackBeyondHorizon:true`, preventing a fake in-year sale plan.

# Gate 6 — Observable and actionable

**Gate verdict: Partial.** Stand age, stage and hay risks are disclosed; the alfalfa-specific deadlines (cut window, final planting, stand expiry) are not surfaced as actionable alerts before irreversible loss.

## Trace tuple

| Element | Trace |
|---|---|
| Public tool/action and schema | `get_field_status`, `get_observation`, `manage_forage action: status`, `get_notices`, `get_profit_levers` |
| Registration/availability predicate | `observe` domain, phase `'*'` (`tool-catalog.md`) |
| Handler | `observabilityToolEntries` field status branches (`observability.ts:1005-1018`, `observe-views.ts:3376-3401`); `manage_forage` status (`registry-work-order-forage.ts:262-362`) |
| Engine mutation | none (read-only) |
| Scheduler/Night caller | `buildObservation` per round; `forageAlerts` via `observe-views.ts:5060` |
| Persisted state | read-only projections of stand, forage seam, notices |
| Observation/alert | `standAgeFactor`, `forageStage` (`alfalfaForageStageForGdd`), `cutIndex`, `valuation.expectedCutsPerYear`, `standLifeYears`; forage windrow moisture band, `daysToBaleWindow`, rain risk, combustionRiskPct, budget closure |
| Recovery action | Each alert names an enabling tool where one exists (combustion → `manage_forage`/`sell_forage`; bale block → `manage_forage`); field-work alerts generally name `harvest_field`. |
| Buyer/disposal gate | n/a |
| Ledger/NAV settlement | n/a |
| Exact source symbols | `src/farmbench/engine/phenology.ts#alfalfaForageStageForGdd`; `src/farmbench/engine/forage.ts#forageAlerts`, `#projectForageWindrows`; `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`; `src/farmbench/engine/observe-alerts.ts` |
| Evidence class | source-verified |

## Disclosure checks

| Hazard | Earliest actionable disclosure | Verdict |
|---|---|---|
| Seeding deadline (Sep 10 catalog / day 250 final) | `plantingWindowDeadlines` deadline observation for unplanted fields (`work-order-planning.ts#plantingWindowDeadlines`) and the booking warning `past_final_planting` | Partial: deadline exists; the late price is not applied on the zoned path (gate 2) |
| Soil temperature | Planting slope gate rejects only at zero predicted seed quality; field status shows soil temp | Partial |
| Stand age | Field status `standAgeFactor` and `valuation.standLifeYears` | Readable but no alert |
| Winterkill | none | **Absent** |
| Cut window | none for alfalfa; `forageCutWindow` is a 3-day mow weather window only inside `manage_forage status` when a windrow is active; canola has a dedicated crust deadline alert (`observe-alerts.ts:1520-1533`) but alfalfa has no equivalent | **Absent** |
| Rain forecast on windrow | `projectForageWindrows.rainRiskDays` and `forageAlerts` rain-hit notice (after the rain) | Partial: forecast risk is in status, not an alert |
| Bale moisture / combustion | `forageAlerts` high-severity combustion notice before the next Night roll; `manage_forage status` publishes moisture and risk | Pass |
| Stand expiry (4-year) | none | **Absent** |
| Zoned stand deletion | none | **Absent** |

## Notes

- `forageAlerts` ids are event-kind alerts: `forage:ready:<field>`, `forage:rain:<field>`, `forage:combustion:<lot>`, `forage:cover`.
- `enablingTool` integrity is enforced by `noticeEnablingTool`/`resolveEnablingTool` (`observe-alerts.ts`), so every published hint resolves to a live registered name; the gap is missing alerts, not phantom names.
- Prior audit finding F2 (no cut-window deadline alert) is still open; nothing in current source implements it.

# Gate 6 — Observable and actionable

**Verdict: Partially functional.**

Stand age and forage stage are published; the forage cut window, rain forecast,
windrow moisture, stored-lot moisture, aging and combustion risk are exposed
with usable enabling tools (`manage_forage`, `sell_forage`). Two alerts the
prompt requires are absent: a seeding-deadline/soil-temperature alert for
alfalfa and a winterkill alert. The cut-month window is not disclosed as a
deadline because it is not gated.

## Trace tuple

| Slot | Evidence |
|---|---|
| Public tool / action and schema | `get_observation` (`registry/observe.ts`), `get_field_status` (`registry/observability.ts`), `manage_forage action=status`, `get_crop_guide` |
| Registration / availability predicate | `get_observation` order 0 phase `*`; `get_field_status` 1.5 phase `*`; `manage_forage` 24.85 phase `M/A/E` (status also phase `*` via tool) |
| Handler | `buildObservation` (`observe.ts`); `observability.ts` field status; `forageToolEntries` status branch |
| Engine mutation | read-only; no mutation on observation |
| Scheduler / Night caller | `buildObservation` called per round by the provider loop; `forageAlerts` merged in `observe-views.ts` |
| Persisted state | reads `cropStand`, `extendedSystems.forage`, `inventory`, `notices` |
| Observation / alert | `observe.forage.cutWindow` (`ADVISORY_PROJECTION_BASIS`), `forage.windrows`, `forage.lots`; `get_field_status` `standAgeYears`, `standAgeFactor`, `standLifeYears`, `cutIndex`, `forageStage`; `forageAlerts` (ready, rain, combustion, aging, cover-shortfall); `UNSAFE_FORAGE_REFUSED` notice |
| Recovery action | `manage_forage`, `sell_forage`, `terminate_crop` (all named by `enablingTool`) |
| Buyer / disposal gate | `sell_forage` refusal codes surfaced after the fact |
| Ledger / NAV settlement | none (read-only) |
| Exact source symbol | `forageCutWindow` (`forage.ts:1348`), `forageAlerts` (`forage.ts:1760`), `fieldDecisionProjection` / `buildObservation` (`observe.ts`), `alfalfaForageStageForGdd` (`phenology.ts:555`) |
| Evidence class | source-verified |

## Earliest actionable disclosures (source-verified)

| Hazard | Earliest disclosure | Enabling tool | Timing |
|---|---|---|---|
| Cut window | `observe.forage.cutWindow` — "next three days are dry enough to cut" / rain-day count, advisory projection | `manage_forage` | every round, before any mow |
| Rain on windrow | `forage:rain:<fieldId>` alert (low) and `projectForageWindrows` projected quality/moisture | `manage_forage` | after the first rained night |
| Windrow ready / moisture | `observe.forage.windrows` projected moisture & quality; `forage:ready` alert (medium) | `manage_forage` | once curing reaches `ready` |
| Bale moisture / combustion | `forage:combustion:<lotId>` (high) with `combustionRiskPct`; `observe.forage.lots` moisture; `observe` storage readout `siloHeatingRisk` | `manage_forage` / `sell_forage` | at baling time, before a Night fire roll |
| Aging / value loss | `forage:aging:<lotId>` at ≥120 days or `heatingRisk` (high/medium), naming `sell_forage` | `sell_forage` | at day 120 |
| Stand age | `get_field_status` `standAgeYears`, `standAgeFactor`, `standLifeYears`, `cutIndex`, `forageStage` | `get_field_status` | any time |
| Winter feed cover | `forage:cover` high when budget is short | `manage_forage` | when budget set and short |

## Gaps

- **No alfalfa seeding-deadline / soil-temperature alert.** The only
  pre-planting soil-temperature alert is canola (`observe-alerts.ts:1782`).
  `get_crop_guide` publishes the catalog `plantingWindow`, but there is no
  proactive alert naming the alfalfa Aug 10–Sep 10 window or `FINAL_PLANTING_DAYS.alfalfa`
  (F-19).
- **No winterkill alert** because no winterkill state exists (F-01).
- **No calendar cut-window alert/deadline** for months 5/6/8/9 because the
  window is not gated or published as a deadline (F-04).
- The `forage.cutWindow` forecast is 1–3 days only; it never warns that the
  catalog cutting month (5, 6, 8 or 9) is closing.

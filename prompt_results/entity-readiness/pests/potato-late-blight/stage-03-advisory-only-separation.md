# Stage 3 — The advisory-only trap (separation)

**Result: fully functional.** Evidence class: **source-verified** (call-site census across `src/`). No runtime probe.

The correct audit outcome is: advisory helpers are *labelled advisory and not credited as settlement*, while the genuinely live helpers are identified. Both halves are present in current source.

## Gate matrix

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | All five helpers exported from `engine/pests.ts`; advisory tools registered in `tools/registry/field-work-advisory.ts`, `info-economy.ts`, `observe-views.ts`. |
| Reachable | Pass | Reached by scouting, observation and forecast paths; no hidden state needed. |
| Executed | Pass | Advisory helpers run on those paths; settlement helpers run on harvest/tick paths. |
| Effective | Pass | `pestLossBand` prices real harvest settlement through `pestSettlementEconomics`; `pestTreatmentDecision` drives real `pestObservationAlerts`; `economicThresholdPressure` sets the real vertebrate floor. |
| Observable/recoverable | Pass | Advisory outputs carry `advisoryOnly: true` / `ADVISORY_PROJECTION_BASIS`; rejection and fallback reasons published. |
| Settled/durable | Pass | Settlement uses state-derived profile id and crop value; advisory values never enter the ledger. |
| Repeatable/economical | Pass | Deterministic helper math; no caller-supplied cost/efficacy in production call sites. |

## Evidence matrix — caller census

| Helper | Production callers (source-verified) | Classification |
|---|---|---|
| `pests.ts#pestDegreeDayPressure` (`:1007`) | `field-work-advisory.ts#232` (forecast), `observe-alerts.ts#2188` (next-day forecast), `observe-views.ts#3295` (degree-day band; loop limited to `corn_rootworm`, `fusarium_head_blight`) | **advisory only** — no settlement caller |
| `pests.ts#pestAdvisoryPressure` (`:1027`) | `field-work-advisory.ts#165` inside `#pestEpidemiologyAdvice` | **advisory only** |
| `pests.ts#pestDailyGrowth` (`:1164`) | No production caller found (`grep` across `src/` returns only its definition); exercised by tests | **advisory / dead helper** |
| `pests.ts#projectResistanceTrajectory` (`:1294`) | No production caller found; only its definition | **advisory / dead projection** |
| `pests.ts#pestLossBand` (`:1234`) | `pests.ts#pestSettlementEconomics` (`:831`), `#pestTreatmentDecision` (`:1105`), `observe-views.ts#3299` | **live for settlement + advisory** |
| `pests.ts#pestTreatmentDecision` (`:1065`) | `pests.ts#pestObservationAlerts` (`:785`), `field-work-advisory.ts#176`, `info-economy.ts#744` | **alert / advisory**, not settlement |
| `pests.ts#economicThresholdPressure` (`:1124`) | `pests.ts#pestTreatmentDecision` (`:1098`), `wildlife.ts#economicThresholdForSpecies` (`:328`) → `#wildlifeFieldFactor` (`:522`) | **live** — sets vertebrate pressure floor |
| `pests.ts#pestSettlementEconomics` (`:820`) | `crop-completion-harvest.ts#1392` → `#pestEconomics` persisted at `:1580` | **live settlement** |
| `field-work-advisory.ts#pestEpidemiologyAdvice` (`:116`) | `field-work.ts#827` in `scout_field.invoke` | **advisory** (`advisoryOnly: true` at `:267`) |

## Complete trace

- **Public tool / action and schema:** scouting `scout_field` (generated closed schema, keys include `fieldId`/`field_id`/`zoneId`/`zone_id`), paid `scout_field_visit` (`info-economy.ts#628`), read-only observation tools (`observe.ts#observeToolEntries`, `observability.ts#observabilityToolEntries`).
- **Registration and availability predicate:** all in `TOOL_REGISTRY`; `providerVisibleTools` (`:968`) + `availableToolsForState` (`:1054`) with no extra gates for these entries.
- **Handler / engine mutation:** `field-work.ts#824–840` builds `epidemiology` with weather, quality, stand GDD, catalog; `pestEpidemiologyAdvice` returns `todayDegreeDays`, `leafWetnessHours`, `degreeDayShare`, `economicThreshold`, `treatment`, `forecast` or `forecastUnavailableReason` (`field-work-advisory.ts#257–287`). It writes no settlement state. `scout_field` persists only the scouting entry and `treatment` decision (`field-work.ts#916–941`).
- **Scheduler/Night caller:** none for the advisory helpers; the live settlement helpers are reached from `agronomy.ts#createAgronomySystem` and `crop-completion-harvest.ts#applyHarvestCompletion` inside the `agronomy` tick slot.
- **Persisted state / invariants:** `scoutingHistory[].treatment` stores the advisory decision (`:932–940`) and is used later by the spray gate (`field-work-resistance.ts#196`), which is the only way advisory advice gates behaviour. `pestEconomics` is persisted on the lot at `crop-completion-harvest.ts#1580`.
- **Observation / alert:** `pestObservationAlerts` is published at `observe-views.ts#5077`; degree-day advisory is labelled `advisoryOnly: true` at `observe-views.ts#3308`; `pest:forecast:*` alerts name provisional profiles with `PROVISIONAL_PEST_LABEL` (`observe-alerts.ts#2208`).
- **Ledger / NAV settlement:** no advisory helper posts a ledger entry. `pestSettlementEconomics` is the only economics helper reaching the lot; the lot feeds NAV through `scoring.ts#computeNav`.
- **Exact source symbols:** `pests.ts#pestDegreeDayPressure`, `#pestAdvisoryPressure`, `#pestDailyGrowth`, `#pestLossBand`, `#projectResistanceTrajectory`, `#pestTreatmentDecision`, `#economicThresholdPressure`, `#pestSettlementEconomics`; `field-work-advisory.ts#pestEpidemiologyAdvice`; `observe-views.ts#5077`.

## Resolved since prior audit

The stale premise "all helpers advisory-only" is resolved: `pestSettlementEconomics`, `pestLossBand`, `pestTreatmentDecision` and `economicThresholdPressure` all have production callers with state consequences. Do not re-report them as dead. The `projectResistanceTrajectory` projection itself remains advisory by design; resistance is compounded by `fieldMoaResistance` instead (stage 7).

## Findings

PLB-01 (Medium) records that the advisory *degree-day band* is the only consumer of the advertised 7.2/29 °C / 320-DD identity; PLB-03 (Low) records the missing provisional label. The advisory-only status itself is correct and is **not** a defect.

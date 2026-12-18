# Stage 3 — Advisory-only separation

**Verdict: Fully functional** (advisory-only helpers correctly labelled; SA-04 Low).
Evidence class: **source-verified** (static caller census; no runtime probe).

## Evidence matrix — caller census

| Helper | Production callers beyond definition/export | Classification | Class |
|---|---|---|---|
| `pests.ts#pestDegreeDayPressure:1007` | `field-work-advisory.ts:232`; `observe-views.ts:3295`; `observe-alerts.ts:2188`; `pests.ts#pestAdvisoryPressure:1038` | Advisory only (scouting report, explain block, forecast alert) | source-verified |
| `pests.ts#pestDailyGrowth:1164` | none in `src/farmbench` (definition/export only); tests reference it indirectly | Advisory-only / dead export (documented) | source-verified |
| `pests.ts#pestLossBand:1234` | `pests.ts#pestSettlementEconomics:831` (live settlement), `#pestTreatmentDecision:1105` (alert/threshold), `observe-views.ts:3299` (advisory) | **Live** through `pestSettlementEconomics` + `pestTreatmentDecision` | source-verified |
| `pests.ts#projectResistanceTrajectory:1294` | none in `src/farmbench`; only `tests/unit/engine/pests.test.ts:142–159` | Advisory-only (multi-season hypothetical) | source-verified |
| `pests.ts#pestTreatmentDecision:1065` | `field-work-advisory.ts:176`; `info-economy.ts:744`; `pests.ts#pestObservationAlerts:785` | **Live** threshold alert / scouting decision | source-verified |
| `pests.ts#pestSettlementEconomics:820` | `crop-completion-harvest.ts:1392` | **Live** harvest economics | source-verified |
| `pests.ts#economicThresholdPressure:1124` | `pests.ts:1098`; `wildlife.ts:328` (`economicThresholdForSpecies` pressure floor) | **Live** (insect threshold + vertebrate floor) | source-verified |
| `agronomy.ts#fieldMoaResistance:623` | `agronomy.ts:1713`; `field-work-resistance.ts:32`; `observe-alerts.ts:4010`; `invariants.ts:714` | **Live** same-mode resistance path | source-verified |

## Complete trace

- **Public tool/action and schema:** advisory surface is `get_crop_guide`,
  `scout_field` (`pestEpidemiologyAdvice` block) and observation alerts; none
  accepts a caller-supplied loss factor, efficacy or crop value.
- **Registration and availability:** helpers are engine exports, not registered
  tools; no shadow registration.
- **Handler:** `field-work-advisory.ts#pestEpidemiologyAdvice:116–288` builds the
  advisory block with `advisoryOnly:true` (267), `todayDegreeDays`, `leafWetnessHours`,
  `economicThreshold` and `treatment`; forecast is bounded to 1–7 days and emits
  `forecastUnavailableReason` when seed/state missing or horizon crosses the year
  boundary (276–284).
- **Engine mutation:** advisory helpers write nothing. Settlement helpers mutate
  only through `crop-completion-harvest.ts` lot creation (stage 4/6).
- **Scheduler/Night caller:** none for advisory helpers; `fieldMoaResistance` is
  read on the nightly tick (`agronomy.ts:1713`) and at spray booking.
- **Persisted state and invariants:** advisory pressure is never a canonical
  `FarmState` member (`pests.ts#pestIncidentAdvisory:217–247`;
  `observe.ts:1023,4412` optional observation-only field). Resistance is derived
  from completed work orders and bounded (`invariants.ts#assertFieldChemicalState:714–717`).
- **Observation/alert:** `observe-alerts.ts#fieldDecisionProjection:3971–4005`
  marks `pestPressure` `basis:'advisory-projection'`, `settlementInput:false`;
  `pestForecastAlerts:2204–2219` marks provisional profiles and labels forecasts;
  `tools.md:37,41` documents the advisory/forecast basis convention.
- **Ledger/NAV settlement:** only `pestLossBand → pestSettlementEconomics → lot
  value` and `pestTreatmentDecision → alert → spray order → ledger cost` reach
  cash/NAV; degree-day and trajectory figures do not.
- **Exact source symbols:** `pests.ts:1007,1164,1234,1294,1065,820,1124`;
  `agronomy.ts#fieldMoaResistance:623`; `field-work-advisory.ts:116`;
  `observe-alerts.ts#pestForecastAlerts:2134`; `observe-views.ts:3295,3299`.

## Findings

SA-04 (Low): keep the boundary honest with `settlementInput:false` and a caller
census; do not route advisory helpers into settlement. The prior audit's "all
helpers advisory-only" premise is stale and is not re-reported (see
[findings-and-fixes.md](findings-and-fixes.md#resolved-since-prior-audit)).

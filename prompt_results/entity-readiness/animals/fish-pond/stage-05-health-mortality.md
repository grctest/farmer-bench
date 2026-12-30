# Stage 05 — Health, mortality and biosecurity

## Verdict

**Partially functional.** The 0.005 daily mortality is applied to persisted
integer stock, never negative, with persisted survival/health, a disposal cost
and a sale-side dead-fish guard; treatment/aeration persist. But there is no
named disease model (F-07), no capacity cost for care (F-09), the mass-mortality
threshold is unreachable (F-15), and disease pressure is a derived heuristic.

## Evidence matrix

| Stage requirement | Public tool / action & schema | Registration & availability | Handler / engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol |
|---|---|---|---|---|---|---|---|---|
| 0.005 daily mortality | — | — | `mortality = 0.005 × (1 + stress)`; `survivalPct = max(40, prev × (1 − mortality))`; `survivingCount = max(0, round(fingerlings × survivalPct/prevSurvival))` | `advanceAquacultureNight` | `fingerlings` integer, `survivalPct`, `healthPct`, `worstNightDeaths`; `assertExpansionState` checks bounds | `POND_MORTALITY` notice; survival readout | `losses` debit / `cash` credit at `5¢/death` | `advanceAquacultureNight`, `FISH_DAILY_MORTALITY_RATE`, `POND_MORTALITY_DISPOSAL_CENTS_PER_FISH` |
| Count never negative | — | — | `Math.max(0, Math.min(previous, …))`; invariants reject negative/non-integer | Night + invariant hub | checked by `assertExpansionState` | — | — | `advanceAquacultureNight`, `invariants-extra.ts#assertExpansionState` |
| Mortality observable before harvest | `get_fish_pond_status` | status phase `*` | `fishPondStatus` exposes `survivalPct`, `healthPct`, `fingerlings` | — | — | `POND_MORTALITY` / `POND_HEALTH_ALERT`; status | — | `fishPondStatus`, `observe-alerts.ts#enterpriseAlerts` |
| Poor water/overstock/disease compound | — | — | `stress = (100−health)/100 + hotDry?0.5 + resourceStress×0.5 + diseaseStress`; density in `pondOxygenPct`; overstock cap 500/acre | Night | `oxygenPct`, `diseasePressurePct`, `waterShortagePct`, `healthPct` | `POND_OXYGEN_ALERT`, `POND_DISEASE_ALERT` | — | `advanceAquacultureNight`, `pondOxygenPct`, `pondDiseasePressure` |
| Health/treatment persists | `manage_fish_pond` action `treat` / `aerate` | order 152.6, M/A/E | `treatFishPond`: health +5, disease −50, 1,200¢; `aerateFishPond`: oxygen +30, 800¢; both are once-per-pond-day | Night honors `lastTreat*` / `lastAerate*` | `lastTreatYearIndex/Day`, `lastAerateYearIndex/Day`; health/disease/oxygen persisted | status + alert enabling `manage_fish_pond` | `veterinary` / `fuel` debit + cash credit | `treatFishPond`, `aerateFishPond`, `advanceAquacultureNight` |
| No caller reset by label | all handlers | ignore caller health/mortality labels | — | — | — | — | — | `treatFishPond`, `careForFishPond`, `advanceAquacultureNight` |
| Disease/water failure durable | — | — | disease pressure from health/survival/oxygen plus shared-water count; water shortage persists; no silent recovery | Night | `diseasePressurePct`, `waterShortagePct` persisted | `POND_DISEASE_ALERT`, `POND_WATER_SHORTAGE` | — | `pondDiseasePressure`, `advanceAquacultureNight` |
| Biosecurity/sale block | `sell_fish` | markets, M/A/E | `fishLotConsumptionBlock` = shared `lotConsumptionBlock` (requireTraceability false); `DEAD_FISH_NOT_SALEABLE` guard on `grade:'dead'` | — | — | `fishOutletRefusalAlerts` for blocked lots | no cash | `sellFish`, `fishLotConsumptionBlock`, `fishOutletRefusalAlerts` |

## Trace

1. `advanceAquacultureNight` runs on every Night for stocked ponds. It computes
   per-pond health from the previous health, care recency, over-ration, water
   shortage and disease pressure; uses `hotDry` weather; converts stress to
   mortality; reduces integer `fingerlings` and updates `survivalPct`.
2. Deaths are removed from the pond (no dead-fish inventory lot), and
   `mortalityDisposalCents = deaths × 5` is posted to `losses` / `cash`.
3. Health is bounded 30–100; survival is bounded 40–100; fingerlings are
   non-negative integers. `assertExpansionState` (invariant hub) rejects
   out-of-bound health/survival/growth and overstocking.
4. `POND_MORTALITY`, `POND_HEALTH_ALERT`, `POND_OXYGEN_ALERT`,
   `POND_DISEASE_ALERT` and `POND_CARE_DUE` notices are emitted with enabling
   tools (`manage_fish_pond`).
5. `treatFishPond` / `aerateFishPond` require a worker (no owner fallback; see
   F-09 for care) and once-per-day stamps; their effects are honored by the
   Night tick.

## Gaps

- **F-07** — no named disease/pathogen, incubation or treatment period; the
  pressure is a heuristic and `treat` is a flat −50.
- **F-09** — care (and treatment/aeration) worker availability does not reserve
  capacity; one worker can service all ponds in a phase.
- **F-15** — the 0.5 mass-mortality share is unreachable under the bound
  mortality formula (max ≈0.0185/night); `worstNightDeaths` is persisted but
  never read.
- Deaths never become inventory; the `DEAD_FISH_NOT_SALEABLE` guard is a
  dormant safety net (no normal path creates a `grade:'dead'` lot).

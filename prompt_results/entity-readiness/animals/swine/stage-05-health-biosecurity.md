# Stage 5 — Health and biosecurity

**Stage verdict: Partially functional.** ASF/PRRS are reportable, a standstill/quarantine is persisted and survives ticks, treatment withdrawals gate the single sale gate, DON feed hazard cuts health/mortality, and bought-in stock can be quarantined. But the standstill length is caller-controlled (floored at 1 day, not 30) and the 3-mile radius is an unconsumed constant. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| ASF/PRRS in reportable set; 30-day trace-back default | source-verified | `livestock-reportable.ts#REPORTABLE_PATHOGENS:17-28`, `#SWINE_REPORTABLE_PATHOGENS:45`, `#REPORTABLE_STANDSTILL_DAYS:48`, `standstillDaysFor:78-82`; `calibrated-livestock.ts:383-387` | pass for default |
| Caller can shorten the lock to 1 day | source-verified | `registry-livestock-followups.ts#reportDiseaseFollowup:365-379` passes `numberArg(input,'standstillDays',30)`; `orderStandstill:114-117` `Math.max(1, floor(...))` | **fail (SW-02)** |
| 3-mile standstill radius enforced | source-verified | `calibrated-livestock.ts#standstillMiles:385`; grep over `src/` finds no consumer | **fail (SW-02)** |
| Lock survives ticks and blocks movement/sale until expiry | source-verified | `livestock-disease.ts#advanceHerdDisease:150-167` decrements `daysRemaining`; `herdQuarantined:128`; `livestockSaleGate:281-290` | pass |
| No caller can self-certify disease-free | source-verified | `orderStandstill` requires a reportable pathogen (`livestock-reportable.ts:105-113`); sale gate derives from `herd.disease`, `herd.treatments`, movement records (`livestock-sale-gate.ts:236-337`) | pass |
| `recordTreatment` / `withdrawalTicksRemaining` gate sale | source-verified | `livestock-health.ts:33-61, 64-72, 90-134`; `livestockSaleGate:292-310`; 37 call sites | pass |
| `feedHazardHealthFactor` produces DON refusal, not a notice | source-verified | `livestock-health.ts:147-161`; `livestock-tick.ts:907-940` (feedQuality, healthPenalty, mortality, notice) | pass |
| Bought-in stock can be quarantined with real state effect | source-verified | `orderStandstill` writes `herd.disease.quarantined`, sale/movement blocked; arrival standstill `livestock-husbandry.ts#arrivalStandstill`, `livestock-sale-gate.ts:266-280` | pass |
| Cleaning/disinfection/mortality persist | source-verified | `care.ts#recordCareTask:292`, `#recordDisposalCareTask:500`; death movement `livestock-tick.ts:1174-1189` | pass |
| Failed biosecurity response produces durable observable failure | source-verified | `observe-alerts.ts:1103-1109, 1280-1281`; `observe-views.ts:1942-1982`; quarantine persists until day count elapses | pass |

## Public tool / action and exact schema

- `manage_livestock action:report_disease` — `pathogen|disease`, `standstillDays` (default 30), `severity` (default 0.6) (`livestock.ts:17`; `registry-livestock-followups.ts:373-379`). `standstillDays`/`severity` keys are admitted by the fallback schema.
- `manage_livestock action:treat` — `product`, `doseMlPerHead`, `route`, `withdrawalTicks`; `action:standstill_status`, `action:depopulate` (`livestock.ts:17`).
- `call_vet`, `schedule_health_programme`, `run_herd_diagnostic`, `vaccinate` through `herdHealthToolEntries`/`animalCareToolEntries` (`tool-catalog.md:17,41`).
- `manage_livestock action:feed` with `moldRisk` triggers `assessFeedHazard` (`livestock-ration.ts:261-319`).

## Registration / availability predicate

`manage_livestock` gated on herd existence (`livestock.ts:18`); `manage_water` gated likewise; `run_herd_diagnostic`/`schedule_health_programme` in `LIVESTOCK_ONLY_TOOLS` (`registry.ts:485-495`) so they also require a livestock domain; all M/A/E.

## Handler

`reportDiseaseFollowup` (`registry-livestock-followups.ts:365+`) resolves the pathogen, derives `fromLiveOutbreak`, calls `orderStandstill`, writes `herd.disease`; `recordTreatment` appends a bounded treatment; `livestockSaleGate` is the single authoritative check called by `sell_product`, `sell_livestock`, `send_to_processing` and movement paths.

## Engine mutation

`herd.disease { pathogen, severity, daysRemaining, quarantined }`, `herd.treatments[]`, `herd.vaccinations[]`, `herd.healthPct`, `herd.feedQuality`, death/movement records, Night notices.

## Scheduler / Night caller

`advanceHerdDisease` called at Night only from `advanceHerdForTick:751-764`; `runNightDomainPasses` (`labor-system.ts`) runs health programme/diagnostic follows; `assertStateInvariants:89` runs on every tick and snapshot read.

## Persisted state + invariants

`invariants-livestock.ts:24-110` bounds health/condition/seams; `invariants.ts:807-812` unique ids; movement records bounded by `HERD_MOVEMENT_CAP` (`livestock-movements.ts`).

## Observation / alert

`observe-views.ts:1963-1974` publishes `disease` and `withdrawalTicks`; `observe-alerts.ts:1280` withdrawal alert, `:1317` standstill alert, `:1109` critical-health alert; `standstill_status` action publishes pathogen/days/quarantine (`livestock-reportable.ts#standstillStatus:144-162`).

## Ledger / NAV settlement

`postEvasionFine` (`livestock-sale-gate.ts:200-228`) posts a once-only `UNREPORTED_MOVEMENT_EVASION_FINE_CENTS = 25_000` with `livestockEvasionFines` marker; depopulation uses `DEPOPULATION_INDEMNITY_RATE = 0.5` (`livestock-reportable.ts:50,182+`); disease health/head loss feeds `livestockNavValueCents` delta.

## Exact source symbols

`livestock-reportable.ts#REPORTABLE_PATHOGENS:17`, `#REPORTABLE_STANDSTILL_DAYS:48`, `#orderStandstill:101`, `#standstillStatus:144`, `#depopulationPlan:182`; `calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE:383`; `registry-livestock-followups.ts#reportDiseaseFollowup:365`; `livestock-disease.ts#herdQuarantined:128`, `#advanceHerdDisease:133`; `livestock-health.ts#recordTreatment:33`, `#withdrawalTicksRemaining:64`, `#feedHazardHealthFactor:147`; `livestock-sale-gate.ts#livestockSaleGate:236`.

## Gaps

- **SW-02 (High)** — caller `standstillDays` bypasses the mandatory 30-day ASF/PRRS trace-back lock; `standstillMiles = 3` never consumed.

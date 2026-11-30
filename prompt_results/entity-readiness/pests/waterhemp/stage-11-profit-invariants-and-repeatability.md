# Stage 11 — Profit, invariants and repeatability — Waterhemp

**Stage verdict:** partially / economics not demonstrated. **Entity:** `waterhemp` on corn, corn_early, soybean. **Evidence:** source-verified unless a row says otherwise.

Persona/frame (analytical only, no runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening scenario, horizon **365 days / one crop year**; a second season is assessed by source arithmetic only. No dispatcher probe, `bun test`, full check chain, or live model provider was run (the prompt permits a probe only with explicit operator authorization, which was not given). Evidence labels: **source-verified** = direct read of current `src/`, `lat.md/`, `README.md`, `CHANGELOG.md`; **committed-artifact** = dated checked-in claim, not proof of today's behaviour; **runtime-probed** = none in this pack; **historical** = predecessor pack retained for finding ids only. Source-derived arithmetic may establish an impossibility; it cannot establish runtime success.

## Complete trace

| Trace field | Current source reality |
|---|---|
| Public tool/action + exact schema | Full season via `scout_field`/`spray_field`/`release_beneficials`/`harvest_field`/sale tools; `end_phase`/`advance_one_day`. |
| Registration / availability | All tools public and phase-gated as above; no runtime run performed. |
| Handler | Deterministic seeded pressure (`pests.ts`, `agronomy.ts:506-511`) and work-order lifecycle. |
| Engine mutation | Pressure, resistance, lot value and cash persist across ticks; second season derives resistance prior-year from `fieldMoaResistance:307-337`. |
| Scheduler/Night caller | Night tick at `agronomy.ts#advanceAgronomy`; harvest work-order completion; year boundary in `tick.ts#runTick`. |
| Persisted state / invariants | `assertStateInvariants` (`state/invariants.ts`) checks seedbank/resistance/pest quality sums; snapshots survive next tick/phase/year. |
| Observation / alert | Observation tail publishes pressure, alerts and resistance each day. |
| Ledger / NAV settlement | Cash postings once per order (`memo` dedupe); NAV uses lot value and cash; `scoring.ts` does not add `pestEconomics` as a separate bucket. |
| Exact source symbols | `tick.ts#runTick`, `scoring.ts#scoreFarmRun`, `state/invariants.ts#assertStateInvariants`, `agronomy.ts:300-404,493-633`. |

## Evidence matrix

| Claim | Status | Evidence class | Source |
|---|---|---|---|
| Second season re-derives resistance | PASS | source-verified | agronomy.ts:307-337 |
| Invariants cover seedbank/resistance | PASS | source-verified | invariants.ts:583-604 |
| 365-day terminal reachability | NOT RE-PROBED | runtime-probed (none) | source-only audit; no dispatcher run |
| Entity economics demonstrated | NOT DEMONSTRATED | source-verified | published cost advisory; no seed-run profit attribution |

## Findings raised by this stage

- **F01 (High)** — `settledPestProfileId` is read but never written in production (full entry in `findings-and-fixes.md`).
- **F07 (High)** — Weed settlement and seedbank are species-agnostic (full entry in `findings-and-fixes.md`).
- **F02 (High)** — Published per-acre treatment cost is advisory, not the posted charge (full entry in `findings-and-fixes.md`).
- **F04 (Medium)** — Fixed 100,000¢/acre proxy prices alerts and booked economics (full entry in `findings-and-fixes.md`).

## Resolved / now-fixed items relevant to this stage

- **Advisory-helper status corrected (source-verified + committed-artifact).** Prior reports called `pestLossBand`, `pestTreatmentDecision`, `projectResistanceTrajectory` and `economicThresholdPressure` dead advisory helpers. Current source gives them live callers: `pests.ts#pestSettlementEconomics:428` -> `crop-completion-harvest.ts:1075`; `pests.ts#pestObservationAlerts:389` -> `observe-views.ts:2693`; `agronomy.ts#fieldMoaResistance:332`; `wildlife.ts#economicThresholdForSpecies:318`. Only `pestDegreeDayPressure:543` and `pestDailyGrowth:682` remain caller-free. `lat.md/precision-agronomy.md:45-47` and `CHANGELOG.md:5` already state this; treat the prompt's "all five advisory" premise as stale reference, not a source defect.
- **Single profile authority (source-verified).** `pests.ts#profileForCropState:264-311` is used by scouting (`field-work-advisory.ts#pestProfileForCrop:88`), crop zones (`crop-zones.ts:1494`), harvest (`crop-completion-harvest.ts:931,1062`) and agronomy (`agronomy.ts:611`); it excludes `provisional` profiles, honours `susceptibleStages` and uses insertion order as the deterministic tie-break. The former separate insertion-order `.find` scan is gone.

## Entity note

Weed guild: generic seedbank/resistance/weed-ladder machinery is live; species-level economics are not.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **profit invariants and repeatability**, the current source is partially functional: `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`. The open item on this stage is V-03/F03 (Degree-day band is advisory-only in the live settlement path). No runtime provider or full test suite was run.

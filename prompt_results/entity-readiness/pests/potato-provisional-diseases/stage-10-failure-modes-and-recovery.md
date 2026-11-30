# Stage 10 — Failure modes and recovery — Potato PVY and blackleg (provisional)

**Stage verdict:** partially functional. **Entity:** `potato_pvy / potato_blackleg` on potato. **Evidence:** source-verified unless a row says otherwise.

Persona/frame (analytical only, no runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening scenario, horizon **365 days / one crop year**; a second season is assessed by source arithmetic only. No dispatcher probe, `bun test`, full check chain, or live model provider was run (the prompt permits a probe only with explicit operator authorization, which was not given). Evidence labels: **source-verified** = direct read of current `src/`, `lat.md/`, `README.md`, `CHANGELOG.md`; **committed-artifact** = dated checked-in claim, not proof of today's behaviour; **runtime-probed** = none in this pack; **historical** = predecessor pack retained for finding ids only. Source-derived arithmetic may establish an impossibility; it cannot establish runtime success.

## Complete trace

| Trace field | Current source reality |
|---|---|
| Public tool/action + exact schema | Guard codes from `spray_field`/`release_beneficials`/`scout_field`: `UNKNOWN_FIELD`, `NO_CROP`, `ZONE_NOT_FOUND`, `ENABLING_TOOL_REQUIRED`/`SCOUT_REQUIRED`, `BELOW_ACTION_THRESHOLD`, `LABEL_RATE_EXCEEDED`, `DUPLICATE_SPRAY`, `INCOMPATIBLE_BENEFICIAL`, `INSUFFICIENT_CASH`, `QUEUED`. |
| Registration / availability | Guards run before handler mutation; `registry.ts:281-342` requires identifying args so empty calls fail validation. |
| Handler | `field-work.ts:222-269`, `field-work-resistance.ts:102-221`, `beneficials.ts:157-192`, `beneficials.ts#beneficialTargetsCrop:304`. |
| Engine mutation | Rejections return unchanged `state`; successful bookings stamp `workOrders` with dedupe ids. |
| Scheduler/Night caller | Queued orders activate only when resources free. |
| Persisted state / invariants | No lot or cash minted on rejection; ledger postings deduped by order id. |
| Observation / alert | Every rejection carries `enablingTool`/reason data for recovery. |
| Ledger / NAV settlement | No double posting; no cash created on failed paths. |
| Exact source symbols | `field-work.ts:222-272`, `field-work-resistance.ts:102-221`, `application-constraints.ts#DUPLICATE_SPRAY`, `#LABEL_RATE_EXCEEDED`, `beneficials.ts:157-192`. |

## Evidence matrix

| Claim | Status | Evidence class | Source |
|---|---|---|---|
| Out-of-stage pest / blocked PHI rejected | PASS | source-verified | agronomy.ts:538-548; spray gate closedWindowBlock |
| Insufficient cash refused without minting | PASS | source-verified | beneficials.ts:161; work-order cash gates |
| Duplicate treatment refused | PASS | source-verified | field-work.ts:251-269 |
| Caller-forged efficacy/cost rejected | PASS (no arg) | source-verified | registry.ts:281-285 |

## Findings raised by this stage

None beyond the shared documentation-drift note; see `findings-and-fixes.md`.

## Resolved / now-fixed items relevant to this stage

- **Advisory-helper status corrected (source-verified + committed-artifact).** Prior reports called `pestLossBand`, `pestTreatmentDecision`, `projectResistanceTrajectory` and `economicThresholdPressure` dead advisory helpers. Current source gives them live callers: `pests.ts#pestSettlementEconomics:428` -> `crop-completion-harvest.ts:1075`; `pests.ts#pestObservationAlerts:389` -> `observe-views.ts:2693`; `agronomy.ts#fieldMoaResistance:332`; `wildlife.ts#economicThresholdForSpecies:318`. Only `pestDegreeDayPressure:543` and `pestDailyGrowth:682` remain caller-free. `lat.md/precision-agronomy.md:45-47` and `CHANGELOG.md:5` already state this; treat the prompt's "all five advisory" premise as stale reference, not a source defect.
- **Single profile authority (source-verified).** `pests.ts#profileForCropState:264-311` is used by scouting (`field-work-advisory.ts#pestProfileForCrop:88`), crop zones (`crop-zones.ts:1494`), harvest (`crop-completion-harvest.ts:931,1062`) and agronomy (`agronomy.ts:611`); it excludes `provisional` profiles, honours `susceptibleStages` and uses insertion order as the deterministic tie-break. The former separate insertion-order `.find` scan is gone.

## Entity note

Two distinct provisional profiles: advisory visibility is honest; no live settlement is claimed.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **failure modes and recovery**, the current source is fully functional at the source-wiring level: `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`. The entity-level caveat (V-03/F03 (Degree-day band is advisory-only in the live settlement path)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.

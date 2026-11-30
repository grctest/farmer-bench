# Stage 03 — The advisory-only trap — Dry bean sclerotinia

**Stage verdict:** partially functional. **Entity:** `dry_bean_sclerotinia` on dry_bean, sunflower. **Evidence:** source-verified unless a row says otherwise.

Persona/frame (analytical only, no runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening scenario, horizon **365 days / one crop year**; a second season is assessed by source arithmetic only. No dispatcher probe, `bun test`, full check chain, or live model provider was run (the prompt permits a probe only with explicit operator authorization, which was not given). Evidence labels: **source-verified** = direct read of current `src/`, `lat.md/`, `README.md`, `CHANGELOG.md`; **committed-artifact** = dated checked-in claim, not proof of today's behaviour; **runtime-probed** = none in this pack; **historical** = predecessor pack retained for finding ids only. Source-derived arithmetic may establish an impossibility; it cannot establish runtime success.

## Complete trace

| Trace field | Current source reality |
|---|---|
| Public tool/action + exact schema | No distinct public tool; advisory helpers are reached through `scout_field`'s `epidemiology` block and observation alerts. |
| Registration / availability | `field-work-advisory.ts#pestEpidemiologyAdvice:107-180` is a pure helper exported at `field-work.ts:1527-1528`; it is not separately registered. |
| Handler | `field-work.ts:534-547` builds the advisory; `pests.ts#pestObservationAlerts:389` calls `pestTreatmentDecision`. |
| Engine mutation | None: all five helpers are pure functions; only the caller persists a scouting entry or alert. |
| Scheduler/Night caller | None. |
| Persisted state / invariants | No new state; alerts are derived from `scoutingHistory` each observation build. |
| Observation / alert | `observe-views.ts:2693` spreads `pestObservationAlerts`; enabling tool `spray_field`. |
| Ledger / NAV settlement | None from advisory helpers themselves; `pestLossBand`/`pestSettlementEconomics` feed booked economics. |
| Exact source symbols | Dead: `pests.ts#pestDegreeDayPressure:543`, `#pestDailyGrowth:682`. Live: `#pestLossBand:755` -> `#pestSettlementEconomics:423` -> `crop-completion-harvest.ts:1075`; `#pestTreatmentDecision:583` -> `pests.ts:389`/`field-work-advisory.ts:163`; `#projectResistanceTrajectory:815` -> `agronomy.ts:332`; `#economicThresholdPressure:642` -> `wildlife.ts:318`. |

## Evidence matrix

| Claim | Status | Evidence class | Source |
|---|---|---|---|
| `pestDegreeDayPressure`/`pestDailyGrowth` have no callers | PASS (dead) | source-verified | pests.ts:543,682; no src/test callers |
| `pestLossBand` dead advisory-only | FAIL (live) | source-verified | pests.ts:428 -> crop-completion-harvest.ts:1075 |
| `pestTreatmentDecision` dead advisory-only | FAIL (live) | source-verified | pests.ts:389; field-work-advisory.ts:163 |
| `projectResistanceTrajectory` dead advisory-only | FAIL (live) | source-verified | agronomy.ts:332 |
| `economicThresholdPressure` dead advisory-only | FAIL (live) | source-verified | wildlife.ts:318; pests.ts:616 |

## Findings raised by this stage

- **F02 (High)** — Published per-acre treatment cost is advisory, not the posted charge (full entry in `findings-and-fixes.md`).
- **F03 (Medium)** — Degree-day band is advisory-only; fixed growth terms remain live (full entry in `findings-and-fixes.md`).
- **F05 (Low)** — Audit prompt/design "advisory-only" premise is stale for four helpers (full entry in `findings-and-fixes.md`).

## Resolved / now-fixed items relevant to this stage

- **Advisory-helper status corrected (source-verified + committed-artifact).** Prior reports called `pestLossBand`, `pestTreatmentDecision`, `projectResistanceTrajectory` and `economicThresholdPressure` dead advisory helpers. Current source gives them live callers: `pests.ts#pestSettlementEconomics:428` -> `crop-completion-harvest.ts:1075`; `pests.ts#pestObservationAlerts:389` -> `observe-views.ts:2693`; `agronomy.ts#fieldMoaResistance:332`; `wildlife.ts#economicThresholdForSpecies:318`. Only `pestDegreeDayPressure:543` and `pestDailyGrowth:682` remain caller-free. `lat.md/precision-agronomy.md:45-47` and `CHANGELOG.md:5` already state this; treat the prompt's "all five advisory" premise as stale reference, not a source defect.
- **Single profile authority (source-verified).** `pests.ts#profileForCropState:264-311` is used by scouting (`field-work-advisory.ts#pestProfileForCrop:88`), crop zones (`crop-zones.ts:1494`), harvest (`crop-completion-harvest.ts:931,1062`) and agronomy (`agronomy.ts:611`); it excludes `provisional` profiles, honours `susceptibleStages` and uses insertion order as the deterministic tie-break. The former separate insertion-order `.find` scan is gone.

## Entity note

Dry-bean disease: dedicated sclerotinia settlement is live; the sunflower host is advertised but unhandled.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **the advisory only trap**, the current source is partially functional: `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`. The open item on this stage is V-03/F03 (Degree-day band is advisory-only in the live settlement path). No runtime provider or full test suite was run.

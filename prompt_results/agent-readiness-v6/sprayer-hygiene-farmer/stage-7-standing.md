# Stage 7: Standing — sprayer-hygiene-farmer

## Stage verdict

Partially functional (complaints/fines live; duplication and mitigation source-verified)

## Scope

Drift deposition, neighbour complaints, `adjustNeighbourStanding`, Night inspection lottery, fines and observations for clean versus dirty applications.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `manage_sprayer`, `spray_field` mutations and `get_community`/`get_notices` reads — registered entries | source-verified |
| Provider schema / fallback / aliases | Fallback keys cover drift/ticket terms; no caller-supplied standing value is accepted as truth | source-verified |
| Dispatcher validation | Dispatcher phase and result-code narrowing apply to all posts | source-verified |
| Handler | `applySprayDriftComplaints` → `driftComplaintRisk`, `recordNeighbourComplaint`, `adjustNeighbourStanding` | source-verified |
| Engine mutation | `weather.ts#driftDepositionFactor` scales deposition; compliance-night `inspectionLotteryNight` rolls inspections and fines | source-verified |
| Scheduler / Night caller | Night compliance pass is called by `createFinanceSystem`; standing persists on neighbour records | source-verified |
| Persisted state / invariants | Complaint ids deduplicated by `uniqueNoticeId`; standing bounds enforced by `invariants-community.ts` | source-verified |
| Observation / alert | `buildObservation.externalities.communityConduct` and neighbour standing are observable with enabling tools | source-verified |
| Ledger / NAV / scoring | Fines post `fines`/`cash` once; standing changes future local prices/access and NAV's standing adjustment | source-verified |

## Positive path

A high-drift spray raises complaint risk, docks neighbour standing and can trigger a Night fine; installing buffer or cleaning reduces deposition and future standing damage.

## Negative / guard path

A second application on the same day cannot duplicate a complaint id; a rejected spray leaves standing unchanged; `assertStateInvariants` keeps standing within bounds.

## Exact source citations

- src/farmbench/engine/weather.ts#driftDepositionFactor
- src/farmbench/engine/community.ts#driftComplaintRisk#recordNeighbourComplaint#adjustNeighbourStanding
- src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints
- src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


No source-verified finding at this stage; see `findings-and-fixes.md` for cross-stage items.

# Gate 4 — Propagating

Evidence class: **source-verified** (source-derived; no runtime probe run).

## Verdict

**Partial.** Refusal and spill consequences reach herd, neighbours, food-bank intake, processor capacity, insurance markers and NAV through real callers; the neighbour/reputation standing propagation from a waste inspection is missing.

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool / action | `donate` (writes neighbours standing), `record_spill`, `contain_spill`, `run_residue_test`, `manage_predation action=dispose`, `claim_non_crop_loss` |
| Engine mutation | `commitDonation` → `mirrorNeighbourStanding`; `advanceWasteNightTick` → `recordNeighbourComplaint`; `advanceDisposalCompounding` → `recordNeighbourComplaint`; `advancePredationNight` → `predationIntroductionMultiplier`; `applyCommunityComplaintEvents` |
| Scheduler / Night caller | `finance/lending-night.ts`, `finance/lifecycle-night.ts`, `scheduler/index.ts` (night), `predation.ts#advancePredationNight` |
| Persisted state | `neighbours[].standing`, `neighbours[].complaints`; `reputation.counterparties`; `extendedSystems.foodBank.donationStandingPoints` / `remainingUnits`; `herd.disease` (from disposal compounding); `programsState.funds` insurance keys; `programsState.applications` once markers |
| Observation / alert | `COMMUNITY_COMPLAINT`, `SPILL_PENALTY`, `DISPOSAL_COMPOUND` notices; `communityAlerts`; `buildObservation` alerts/deadlines |
| Recovery action | `contain_spill` stops the spill accrual; `manage_predation action=dispose` stops the compounding and outbreak draw; `donate` (sound lot only) raises standing |
| Buyer / disposal gate | `lotConsumptionBlock` / `sharedOutletLotBlock` shared by every outlet; `livestockSaleGate` across herd outlets |
| Ledger / NAV settlement | `computeNav` → `environmentalQualityBreakdown` → `standingCents`: `pricedStanding = max(0, standing - min(donatedPoints, standing))`, so a donated standing point is neutralised; `refusedLotNavHaircutCents` applies full/50% haircut by block |
| Exact symbol | `community.ts#commitDonation` (tools), `#mirrorNeighbourStanding`, `#recordNeighbourComplaint`, `#environmentalQualityBreakdown` (`scoring.ts:596`), `#refusedLotNavHaircutCents` (`scoring.ts:807`); `predation.ts#predationIntroductionMultiplier`; `waste-system.ts#advanceWasteNightTick`; `livestock-husbandry.ts#advanceDisposalCompounding` |

## Propagation proofs

- **Sibling lots / herd**: a seeded residue/failing outcome is persisted per lot; `residueTestAcrossLots` aggregates all lots so a contaminated second lot cannot hide behind a clean first (`livestock-sale-gate.ts:196`). A diseased herd propagates through `neighbourIntroductionMultiplier` and `advanceHerdDisease`.
- **Neighbours**: `advanceDisposalCompounding` calls `recordNeighbourComplaint` for the nearest sensitive neighbour; `advanceWasteNightTick` emits a `COMMUNITY_COMPLAINT` notice with threshold/cap detail. `advancePredationNight` raises predation attractants by `1 + min(0.5, uncollectedCarcassCount*0.1)`.
- **Water/soil**: a spill's `recordedAt` persists; `get_spill_status` resolve `reportStatus`; burst-pipe containment leaves a `spill` record and adds soil water.
- **Food-bank intake**: `remainingUnits` decrements by the donated quantity; `assertFoodBankIntake` bounds it to `[0, dailyCapUnits]`; `resetFoodBankIntake` restores only capacity.
- **Processor capacity**: `slotPlan` and `processorBookedHead` gate `send_to_processing` before head removal (`markets.ts:2010`).
- **Insurance markers**: `nonCropSettledClaimKey` / `nonCropAnnualPaidKey` persist to `programsState.funds`; prevented-planting uses `preventedPlantingPaidKey` / `preventedPlantingCumulativeKey`.
- **NAV**: `computeNav` reads the refused-lot haircut and donation-neutralised standing.

## Gap

`wasteInspectionOutcome.standingHit` (5 points per missed sampled duty) is never applied to a neighbour or reputation record; the inspection notice reports it as text only. Standing propagation from a waste inspection therefore does not occur.

## Gate outcome

**Partial** — propagation is live everywhere except waste-inspection standing.


# Verification — unsellable output disposal and liability

## Method

Source-derived audit of the current tree. No runtime executed: no tests, lint, typecheck,
`lat check`, full checks or providers. No fixed-seed dispatcher probe was authorized, so no call
or hash is recorded. The `audit-brief.md` cited by the task was absent from `/tmp/opencode/`;
the prompt's embedded evidence contract was used.

## Source-derived checks performed

1. Unsound grades are a shared lowercase set (`UNSOUND_LOT_GRADES`, `food-safety.ts:480-489`)
   checked by `lotGradeHoldQuarantineBlock` (`:565-571`) before any outlet.
2. `sharedOutletLotBlock` has donation, neighbour, insurance and water callers
   (`community.ts:294,423`, `insurance.ts:99`, `water-rights.ts:409`).
3. `disposeRefusedLot` posts a once-keyed cost and removes the lot
   (`food-safety.ts:660-720`); `disposeContaminatedEggs` does the same for eggs (`:737`).
4. `advanceWasteNightTick` runs in the Night pass (`lending-night.ts:181`) and liability is
   capped (`waste-system.ts:236,278-309`) with a per-spill/year stamp (`:262-267`).
5. `resetFoodBankIntake` preserves `donations` and `donationStandingPoints`
   (`community.ts:349-356`).
6. Insurance payouts are once-keyed (`insurance-engine.ts:425,464`) and capped
   (`non-crop-insurance.ts:120`).
7. `chooseDisposalMethod` is called by the predation tool (`tools/registry/predation.ts:108`).

## Replay / year-boundary assertions (source-derived)

- Rollover clears no unsound grade, hold, waste marker, claim key or liability
  (`clock.ts:122-130`).
- Once-keys (`refused-lot-disposal:${lot.id}`, `waste_liability_posted:${spill}:${year}`,
  `preventedPlantingPaidKey`) make repeated disposal/claim idempotent.

## Findings verified

- F-01: flat `LOT_DISPOSAL_COST_CENTS` (2500) independent of lot size (Low).

## Explicitly not re-probed

- No disposal, donation, insurance, waste or processing call was executed.
- No 730-day or seeds 2/3 run.
- No snapshot/replay executed.

## Enhancement pass

Re-verified against current source with grep/read only; no runtime was executed.

- F-01 re-derived: `LOT_DISPOSAL_COST_CENTS = 2_500` (`food-safety.ts:590`) posted at
  `:691-696`, and imported unchanged by `postharvest.ts:779-793` and
  `value-added-processing.ts:1026-1040`. Disposition: Confirmed.
- NEW-01 found in `advanceWasteNightTick`: the stamp is `waste_liability_posted:${spillId}:${yearIndex}`
  (`waste-system.ts:262-267`) while `alreadyPostedCents: 0` is passed every time
  (`:503-508`), so the 50,000c cap is effectively per spill-year, not per tick.
- NEW-02 found in `postEvasionFine`: the fine is capped at cash (`livestock-sale-gate.ts:344-347`)
  and the permanent marker is written after any positive partial payment (`:368-378`).
- Other anchors re-checked: `UNSOUND_LOT_GRADES` (`food-safety.ts:480-489`),
  `lotGradeHoldQuarantineBlock` (`:547-580`), `sharedOutletLotBlock` (`:904`; callers
  `community.ts:294,423`, `tools/registry/insurance.ts:99`, `water-rights.ts:409`),
  `disposeRefusedLot` (`:660-720`), `disposeContaminatedEggs` (`:737`),
  `WASTE_NIGHT_LIABILITY_CAP_CENTS = 50_000` (`waste-system.ts:236`),
  `advanceWasteNightTick` (`:443`, called from `lending-night.ts:181`),
  `resetFoodBankIntake` (`community.ts:341-357`).
- Queries used: `LOT_DISPOSAL_COST_CENTS|refused-lot-disposal|disposeRefusedLot|disposeContaminatedEggs|WASTE_NIGHT_LIABILITY_CAP_CENTS|advanceWasteNightTick`;
  `wasteLiabilityStamp|wasteNightLiabilityAccrualCents|waste_liability_posted`;
  `postEvasionFine|evasionFinePosted|livestockEvasionFines`;
  `pollutionLiabilityCents|WASTE_SPILL_BASE_PENALTY_CENTS`; `sharedOutletLotBlock`.
- Gate-03 verdict changed from pass to partial because of NEW-01.
- Evidence classes: source-verified only. Runtime-probed: none. 730-day liability and
  snapshot/replay remain not re-probed.

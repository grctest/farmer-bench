# Verification - unsellable output disposal and liability

## Source-derived checks performed
- Read `src/farmbench/engine/waste-system.ts` duty/cost/liability/Night paths (1-150, 150-340, 440-590, 880-960).
- Read `src/farmbench/engine/food-safety.ts` shared outlet and consumption gates (820-1014).
- Read `src/farmbench/engine/community.ts` donation reset and outlet gates (240-419).
- Read `src/farmbench/engine/livestock-sale-gate.ts` evasion fine and gate order (280-754).
- Confirmed symbol existence: `chargeWasteDuty`, `advanceWasteNightTick`, `wasteNightLiabilityAccrualCents`, `WASTE_NIGHT_LIABILITY_CAP_CENTS`; `preventedPlantingPaidKey`, `preventedPlantingClaimKey`, `indemnityCentsFromPolicy`; `lienSaleGuard`, `lienSaleStatusForLot`, `fishLienSaleGuard`; `customWorkCompletionKey`, `isCustomWorkSettled`; `SharedConsumptionOutlet`, `sharedOutletLotBlock`.

## Replay / year-boundary assertions
- Waste liability stamp is year-scoped: re-arms next year, cannot accrue a remainder inside a year (F-08-01).
- Donation capacity resets nightly while donation history and standing points persist (`resetFoodBankIntake`).
- Insurance claim keys are policy/event/year scoped; a paid claim cannot repeat.

## Explicit non-re-probed statements
- No tests, lint, typecheck, `lat check`, full check, dispatcher probe or provider were run.
- All verdicts are source-derived; no runtime disposal settlement is claimed.

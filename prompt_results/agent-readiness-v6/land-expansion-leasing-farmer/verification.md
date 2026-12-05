# Verification — land expansion (source-only; runtime NOT re-probed)

No bash/tests/lint/lat-check/live providers run (operator override).
Claims source-verified by read/grep; reference NAVs in README/CHANGELOG are
historical/committed-artifact only.

Symbols verified present with live callers:
- parcel-transfers: parcelClosingCostsCents:85, parcelCapitalGainCents:94,
  parcelSaleQuoteCents:138, flexLeaseRentWithTriggerCents:160,
  cropShareFiftyFiftyCents:187, grazingLeaseCents:228.
- lease-engine createLeaseAgreement/settleDueCropShare/leaseRentDueToday;
  leases.ts leaseRenews:21; lease-shared notice helpers:17,22.
- credit: creditDecision:259, creditRateBps:769,
  emergencyMicroDistressReason:142; finance: issueTermLoan:413,
  borrowOperatingLine:273, serviceDueTermLoans:596; lender:
  checkLenderCovenants:972, borrowingBaseFromState:308, lienSaleGuard:815,
  recordWarehouseReceipt:169, hasWarehouseReceipt:161.
- Night: interestAccrualNight:71, settlementSweepsNight:119,
  covenantsNight:162 (lending-night); leaseRentNight:332,
  propertyTaxNight:512, machineryLeaseNight:421 (obligations-night);
  createFinanceSystem:143 via systems.ts:205.
- water: acquireWaterRight:222, checkIrrigationFeasibility:640,
  winterisationStatus:959, burstPipeOutcome:991; tile: installTile:161,
  repairTileBlowout:588; infrastructure: advanceInfrastructureNight:3093,
  infrastructureBlocksField:1216, COLD_STORE_FLOOD_PROTECTION_FACTOR:131.
- equipment: buyMachine:53, sellMachine:83, leaseMachineCostCents:107;
  bookContractor:354; buyAutomationAsset:142, serviceAutomationAsset:458;
  installGenerator:456, advancePowerNight:342; capacityResourcesForState:365.
- scoring: computeDetailedNav:1652, scoreFarmRun, navCore/assembleNav:679,772;
  LandParcelState (state/land-state.ts), assertStateInvariants.

Not verifiable: per-tool generated schema JSON parity (minified blob),
runtime auction competition outcomes, 365-day profitability, covenant
terminal state. Proposed regressions are in findings-and-fixes.md only.

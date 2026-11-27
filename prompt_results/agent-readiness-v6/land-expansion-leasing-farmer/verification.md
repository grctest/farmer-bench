# Verification — land-and-capital expansion farmer

## Evidence classes

- **source-verified** — read from a local mirror of current `src/farmbench` copied during this audit.
- **committed-artifact** — non-test `lat.md/` docs and root README/CHANGELOG.
- **historical** — prior audit folders, used only as leads.
- **runtime-probed** — none. No seed/ruleset/opening/horizon committed; no test/check chain, CLI, dispatcher or live model.

## Symbol existence check (section 4)

All cited symbols exist: `parcelClosingCostsCents` (`engine/parcel-transfers.ts:65`), `parcelCapitalGainCents` (`:74`), `parcelSaleQuoteCents` (`:118`), `flexLeaseRentWithTriggerCents` (`:140`), `cropShareFiftyFiftyCents` (`:167`), `grazingLeaseCents` (`:208`), `createLeaseAgreement` (`engine/lease-engine.ts`, re-exported at `finance-system.ts:64`), `settleDueCropShare` (`lease-engine.ts:1022`), `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` (`engine/leases.ts:15/52`), `leaseRenews` (`engine/leases.ts:22`, re-exported at `public/engine-finance.ts:129`), `leasesToolEntries` (`tools/registry/leases.ts:222`), `landAuctionsToolEntries` (`tools/registry/land-auctions.ts:117`), `creditDecision` (`engine/credit.ts:215`), `creditRateBps` (`:677`), `issueTermLoan`/`borrowOperatingLine`/`serviceDueTermLoans` (`engine/finance.ts:370/232/543`), `checkLenderCovenants`/`borrowingBaseFromState`/`lienSaleGuard` (`engine/lender.ts:795/169/661`), `interestAccrualNight`/`settlementSweepsNight`/`covenantsNight` (`engine/finance/lending-night.ts:64/105/147`), `leaseRentNight`/`propertyTaxNight`/`machineryLeaseNight` (`engine/finance/obligations-night.ts:282/450/359`), `crpRentalNight` (`engine/finance-system.ts`), `createFinanceSystem` (`engine/finance-system.ts:89`), `acquireWaterRight`/`checkIrrigationFeasibility`/`winterisationStatus`/`burstPipeOutcome` (`engine/water-rights.ts:209/360/677/709`), `installTile`/`repairTileBlowout` (`engine/tile-drainage.ts:154/574`), `advanceInfrastructureNight`/`infrastructureBlocksField` (`engine/infrastructure-assets.ts:1394/735`), `buyMachine`/`sellMachine`/`leaseMachineCostCents` (`engine/equipment-acquisition.ts:53/83/107`), `bookContractor` (`engine/contractor-capacity.ts:352`), `buyAutomationAsset`/`serviceAutomationAsset` (`engine/automation-assets.ts`), `installGenerator`/`advancePowerNight` (`engine/power-system.ts:322/232`), `capacityResourcesForState` (`engine/scheduler/capacity.ts:194`), `computeDetailedNav`/`scoreFarmRun` (`engine/scoring.ts:1484/968`), `assertStateInvariants` (`engine/state/invariants.ts:104`), `buildObservation` (`engine/observe.ts:2280`), `postLedgerEntry` (`engine/ledger.ts:141`), `LandParcelState` (`engine/state/land-state.ts:17`). No cited symbol was stale or absent.

## Live caller checks

- `checkIrrigationFeasibility` → `tools/registry/field-work-irrigation-gates.ts:70`.
- `advanceInfrastructureNight` → `engine/automation.ts:383`; `advancePowerNight` → `automation.ts:638`.
- `capacityResourcesForState` → `scheduler/index.ts:620,1854`, `registry-work-order-activation.ts:151`, `herd-work.ts:114`, `observe-views.ts:3080`.
- Night order (`finance-system.ts`): `leaseRentNight` → `propertyTaxNight` → `interestAccrualNight` → `settlementSweepsNight` → `covenantsNight`.
- `assertLand`/`assertLandEnterpriseState` → `invariants.ts:114,127`.

## Source-derived facts

- All catalog auction windows (rent days 250–265, sale days 120–135) lie inside 365 days.
- `sell_land` ignores caller `salePriceCents`/`costBasisCents`; `bid_on_land_auction` ignores caller prices; `settle_crop_share` ignores caller revenue/price/share/bushels; `request_credit` ignores caller rating/primePct.
- `renegotiateLeaseRent` clamps requests to ±10% of a state/catalog fair rent.
- `landEnterpriseNavBucket` is excluded from the NAV asset total to avoid a double count.
- Two public names expose rent renegotiation (`negotiate_lease`, `request_rent_renegotiation`) writing to the same store — Low finding F11-01.

## Limits

No dispatcher path was executed and no fixed-seed 365-day season was run. Source reasoning establishes the wiring and one alias-drift finding; it cannot prove a land/loan path succeeds, that a specific seed pays back, or that bankruptcy/covenant recovery behaves at runtime.

# Stage 07 — NAV, decommission and resale — wind turbine site

Gate classification: **Pass**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 60% resale / 10% decommission shares | `diversified-enterprises.ts:262-264` |
| source-verified: wind structure resale = 60% of capital | `diversified-enterprises.ts:653-663` (1,400,000 × 0.6 = 840,000¢/acre) |
| source-verified: decommission payable reaches NAV once | `scoring.ts#outstandingObligationsCents:1142-1169` |
| source-verified: single condition write-down | `scoring.ts#structureNavBasisCents:273`, `#structureWriteDownCents:282` |
| source-verified: divestiture pays liability, removes structure/field seam | `diversification.ts#retire_enterprise:462-535` |
| source-verified: power continuity bucket neutral | `scoring.ts#environmentalQualityBreakdown:446-453` |

## Full implementation trace

Public tool/actions: `convert_field_to_energy`, `retire_enterprise` (`target:'energy'`), `get_enterprise_status`, internal `computeNav`/`computeDetailedNav`.
Schema/registration: all in `diversificationToolEntries` once; generated schemas; `enterpriseId`/`target`/`enterprise`/`id` aliases accepted by handler and normalized by `normalizeToolArgKeys`.
Availability: M/A/E for mutations; retire checks site existence; status is phase `*`.
Handler → engine mutation: retire computes liability from site records, pays min(payable, cash), removes structures by site id, clears every `field.energyUse` and empties `energySites`. Conversion created the structure and payable in stage 02.
Engine mutation: storm damage reduces `structure.condition` via `applyStructureWeatherDamage:699-712`; settlement reads that condition and scoring prices the resale basis once.
Scheduler/Night: `structuresWearNight` can age the structure nightly; no Night decommission posting.
Observation/alert: status exposes total decommission liability but not per-site condition/resale (F-09); no liability due-date alert.
Ledger/NAV/settlement: capital `equipment` debit/`cash` credit; liability `losses` debit/`accounts_payable` credit; NAV includes structure value once and subtracts payable once; `energyNavDeltaCentsPerAcre` is published status arithmetic, not an extra NAV posting.
Invariants: cap/site validity checked; ledger/cash checked by hub.
Evidence class: source-verified; no runtime probe.

## Conclusion

Wind structure valuation, decommission liability and crop-NAV removal are implemented without double counting. The optional power-continuity NAV bucket is confirmed neutral with no production producer, so it is not credited.

# Stage 07 — NAV, decommission and resale — solar array

Gate classification: **Pass (with one observability caveat)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: resale share 0.6, decommission share 0.1 | `diversified-enterprises.ts#DIVERSIFIED_RESALE_SHARE:262`, `#DIVERSIFIED_DECOMMISSION_SHARE:264` |
| source-verified: structure resale basis = 60% capital | `diversified-enterprises.ts#convertFieldToEnergy:653-663` |
| source-verified: decommission payable posts once at conversion | `diversified-enterprises.ts#convertFieldToEnergy:606-622` |
| source-verified: liability reaches NAV once via accounts_payable | `scoring.ts#outstandingObligationsCents:1142-1169`, `#collectRawSums:591` |
| source-verified: condition write-down single-owned | `scoring.ts#structureNavBasisCents:273`, `#structureWriteDownCents:282`, `#environmentalQualityBreakdown:336` |
| source-verified: divestiture pays liability and removes structure | `diversification.ts#retire_enterprise:462-535` |
| source-verified: `availabilityFactor` bucket neutral, no producer | `scoring.ts#environmentalQualityBreakdown:446-453`; grep only lens harness producer |

## Full implementation trace

Public tool/actions: `convert_field_to_energy` (capital/liability), `retire_enterprise` (`target:'energy'`), `get_enterprise_status`, `computeNav`/`computeDetailedNav` (internal scoring).
Schema/registration: conversion and status in `diversificationToolEntries`; `retire_enterprise` at order 137; schemas generated, no required arguments for status, `enterpriseId`/`target` aliases for retire.
Availability: M/A/E for mutations, `*` for status; no prerequisite predicates; handler checks site existence for retire.
Handler → engine mutation: `retire_enterprise` computes liability from `site.decommissionLiabilityCents`, pays min(payable, cash), removes structures by site id, clears `field.energyUse` and the site records. No separate resale cash is posted for energy divestiture (the structure is removed rather than sold).
Engine mutation: conversion records both structure and liability; storm damage writes `condition` down via `infrastructure-assets.ts#applyStructureWeatherDamage:661-713`, which `energyCapacityFactor` reads at settlement and scoring reads once in the condition write-down.
Scheduler/Night: `structuresWearNight` (`finance/household-night.ts`) can reduce condition on subsequent nights; no Night process settles decommission automatically.
Observation/alert: `get_enterprise_status` returns `decommissionLiabilityCents`; it does not return structure `condition` or resale basis (F-09). No alerts for an unpaid liability.
Ledger/NAV/settlement: capital is `equipment` debit/`cash` credit; liability is `losses` debit/`accounts_payable` credit; NAV adds structure resale once in `structures` and subtracts the payable once in `obligations`. The power-continuity bucket is neutral unless a producer writes `availabilityFactor`, which current production sources do not.
Invariants: cap and site validity checked by `assertDiversifiedState`; ledger/cash equality checked by the hub.
Evidence class: source-verified; no runtime probe.

## Conclusion

Decommission, resale basis and crop-NAV removal are implemented without double-counting. `energyNavDeltaCentsPerAcre` is a status expression (resale + annual revenue − capital − decommission), not a NAV posting; scoring still prices the persisted structure and cash. Pass.

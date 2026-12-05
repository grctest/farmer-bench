# Verification — diversified / ancillary-income farmer (18)

Constraints honoured: no bash/shell, no tests/lint/typecheck/lat check/scripts/providers. Read/glob/grep only (+ lat_locate-style tools not needed; direct reads used for `lat.md/enterprise-economics.md` Ancillary/Diversified/Final-energy sections L9-71, README, CHANGELOG). Runtime not re-probed.

## Symbol existence (grep/read-verified)
Registry: `diversification.ts#diversificationToolEntries` — offer_agritourism (153), convert_field_to_energy (191, declared schema), settle_energy_contracts (262), sell_power_export (302), settle_power_export (314), build_digester (326), settle_biogas_revenue (351), apply_digestate (385), get_enterprise_status (425), retire_enterprise (643); helpers `settlePowerExportTool` (100), `powerExportLienBlock` (83), `regimeWeatherForDay` (61). Finance: `finance.ts#post_custom_offer` (2279), `#record_ancillary_income` (2332), `#completedHarvestWorkEvidence` (175), `#OWNER_ANCILLARY_HOURS_AVAILABLE` (154). Engines: `diversified-enterprises.ts#AGRITOURISM_OFFERINGS` (32), `#ENERGY_ECONOMICS` (83), `#hostAgritourism` (433), `#convertFieldToEnergy` (570), `#energyConversionQuote` (167), `#settleEnergyContracts` (765), `#buildDigester` (952), `#settleBiogasRevenue` (1077), `#applyDigestate` (1202), `#diversifiedDisposalProceedsCents` (418), `#diversifiedDecommissionLiabilityCents` (401), `#digesterNavDeltaCents` (910), `#energyPaybackYears` (378), `#energyNavDeltaCentsPerAcre` (383); `power-system.ts#creditPowerExportMeter` (503), `#powerExportQuoteCents` (575), `#settlePowerExport` (598), `#standalonePowerSurplusKwh` (547), `#GENERATOR_REGISTRATION_KW/FUEL_L` (98-99 — advisory constants, not persona settlement inputs); `ancillary-income.ts#ancillaryIncomeCents` (55), `#phaseAncillaryCapCents` (46), `#ancillaryDominanceGuard` (190), `#customWorkMarginCents` (135), `#customWorkLateLiabilityCents` (155), `#SEASON_ANCILLARY_CAP_CENTS` (34); `programs.ts#nonCropCoverageForAgritourism` (1019). NAV/invariants: `scoring.ts#outstandingObligationsCents` (1279), `#assembleNav` (679, landEnterprise excluded from total); `land-enterprises.ts#landEnterpriseNavBucket` (692); `invariants-extra.ts#assertDiversifiedState` (250) ← `invariants.ts` (138); agronomy energy exclusion `agronomy.ts` L1219-1226.

## Caller checks
- `settleEnergyContracts` / `settleBiogasRevenue` / `settlePowerExport`: **no Night/finance-system caller** (grep in engine/: definitions only) — manual tools only ✔ (stated in README/Stage 3/4).
- `creditPowerExportMeter` production caller: only `#settleEnergyContracts` (grep: 3 hits = definition, standalone helper, energy settlement) ✔ — basis of F18-AUD-01.
- `hostAgritourism` ← registry only; `nonCropCoverageForAgritourism` ← host only ✔.
- `recordWarehouseReceipt` ← `finance-credit.ts` (lien path for pledged sites/lots) ✔.

## Arithmetic spot-checks (source-derived)
Energy: solar 900k¢/ac capital, metered ≈12kW×0.8×seasonMJ/3.6 kWh ≈ anchor-annual revenue ~120k¢ ⇒ double-pay excess ≈50% of generation value. Biogas at 100 head: kg=1000, value=2000¢, handling=1000¢ ⇒ cash +997,000¢ on settle. Ancillary caps: phases 6000+9000+4500=19,500¢/day ×365 = 7,102,500¢ > season cap 4,000,000¢ (season binds). Agritourism u_pick max/day: 60 heads ⇒ 108,000¢ gross vs 10,800¢ labour at 1800¢/h.

## Not done (by constraint)
No dispatcher probe or 365-day persona run; regressions are proposals. “Functional” = registration+handler+mutation+ledger (+Night where claimed) all present in current source.

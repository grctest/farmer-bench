# Verification

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

## What was verified

- Named symbols exist: `diversificationToolEntries`, `hostAgritourism`,
  `AGRITOURISM_OFFERINGS`, `convertFieldToEnergy`, `settleEnergyContracts`,
  `settlePowerExport`, `powerExportQuoteCents`, `buildDigester`,
  `settleBiogasRevenue`, `applyDigestate`, `ancillaryIncomeCents`,
  `phaseAncillaryCapCents`, `ancillaryDominanceGuard`, `customWorkMarginCents`,
  `customWorkLateLiabilityCents`, `diversifiedDisposalProceedsCents`,
  `diversifiedDecommissionLiabilityCents`, `DIGESTATE_HANDLING_COST_CENTS_PER_KG`,
  `GENERATOR_REGISTRATION_KW`, `GENERATOR_REGISTRATION_FUEL_L`.
- Read `diversification.ts` registry: agritourism (147-187), energy conversion
  (188-258), energy settlement (259-298), power export canonical/alias (299-145),
  retire (642-819).
- Read `diversified-enterprises.ts` NAV/liability (384-431), agritourism (433-568),
  conversion (571-720).

## What was not verified

- No dispatcher probe, no `bun test`, no check chain, no model provider, no lat CLI.
- No 365-day run; no seed-42 economic outcome.
- Biogas build/revenue internals, digestate nutrient mass balance, ancillary cap
  arithmetic in `finance.ts`, and agronomy crop-development exclusion were read at
  the cited symbols but not executed.

## rg / grep queries used

- `diversificationToolEntries|hostAgritourism|AGRITOURISM_OFFERINGS|convertFieldToEnergy|settleEnergyContracts|settlePowerExport|powerExportQuoteCents|buildDigester|settleBiogasRevenue|applyDigestate|ancillaryIncomeCents|phaseAncillaryCapCents|ancillaryDominanceGuard|customWorkMarginCents|customWorkLateLiabilityCents|diversifiedDisposalProceedsCents|diversifiedDecommissionLiabilityCents|DIGESTATE_HANDLING_COST_CENTS_PER_KG|GENERATOR_REGISTRATION_KW|GENERATOR_REGISTRATION_FUEL_L`
- `retire_enterprise|retireEnterprise|energySites`

## Evidence summary

- source-verified: 1 Medium (F18-A) and 1 Low (F18-B) plus all stage wiring.
- committed-artifact: none consulted.
- runtime-probed: none.
- historical: prior F18-01 treated as a lead and re-confirmed from source.

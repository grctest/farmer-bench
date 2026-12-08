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

## Enhancement pass

Re-verified against current source (no runtime, no tests, no lat CLI):

- F18-A: `retire_enterprise` energy still clears `energySites` after paying only `min(liability, payable, cash)` (`diversification.ts:699-771`); `unpaidDecommissionCents` is still `payableCents - cashPaidCents` (`:769`); `diversifiedDecommissionLiabilityCents` still sums only live sites/digesters (`diversified-enterprises.ts:402-416`). **Corrected**: NAV is not lost - `outstandingObligationsCents` subtracts the full `accounts_payable` (`scoring.ts:1279,1296-1304`); only the `get_power_status` attribution (`diversification.ts:553-554`) and the reported residual are wrong.
- F18-B: alias-only `NOTHING_TO_SETTLE` mapping still at `diversification.ts:134-139`. Confirmed.
- New: the energy retirement branch posts no disposal proceeds although the structure resale value is in NAV and the digester branch realizes the same value (`diversification.ts:699-771` vs `:780-819`; `diversified-enterprises.ts:419-431`).

Not re-verified: any runtime outcome or 365-day economic result; no dispatcher probe was authorized.

Queries/reads used: `grep diversifiedDecommissionLiabilityCents`, `grep get_nav_breakdown|navBreakdown`, `grep accounts_payable` in `engine/finance`, `grep decommissionLiabilityTotalCents`, `grep sell_power_export|settle_power_export`, `grep export function <named symbols>`; reads of `diversification.ts:110-145,525-560,635-878`, `diversified-enterprises.ts:380-720`, `scoring.ts:560-783,1250-1305,1560-1662`, `observability.ts:1400-1479`, `power-system.ts:430-549`.

Evidence-class summary: source-verified - F18-A (corrected), F18-B, NEW-01; committed-artifact/historical - none relied on; runtime-probed - none.

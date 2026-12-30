# 07 — NAV, decommission and resale

## Scope

Verify `DIVERSIFIED_RESALE_SHARE = 0.6`, the decommission liability and
`energyCapacityFactor` reach `computeNav`/`computeDetailedNav` once, and that a
converted field removes its crop NAV without double-counting the structure.

## Complete trace

| Link | Symbol / location | Evidence |
|---|---|---|
| Resale share | `DIVERSIFIED_RESALE_SHARE = 0.6` (`diversified-enterprises.ts:295`) | source-verified |
| Decommission share | `DIVERSIFIED_DECOMMISSION_SHARE = 0.1` (`:297`) | source-verified |
| Structure write | conversion creates `structures[]` row `{ id: site.id, condition: 100, resaleValueCents: round(capital × 0.6) }` (`:960-970`) | source-verified |
| Liability post | debit `losses`, credit `accounts_payable` = `round(capital × 0.1)` (`:936-948`) | source-verified |
| NAV structures bucket | `computeNav` → `rawNavSums` → `structureNavBasisCents` returns stamped `fullResaleValueCents` (or `resaleValueCents`) (`scoring.ts:884-891`, `:454-480`) | source-verified |
| Condition write-down | `structureWriteDownCents` subtracts `resaleValueCents − fullResaleValueCents` so the net equals the conditioned resale (`scoring.ts:470-485`, `:522` `structureConditionCents`) | source-verified |
| Condition mutation | `applyStructureWeatherDamage` / `structuresWearNight` update `condition` + `resaleValueCents` via `applyStructureConditionWrite` (`infrastructure-assets.ts:1495`, `finance/structure-wear-night.ts`, `machinery.ts:527`) | source-verified |
| Liability in NAV | `outstandingObligationsCents` sums `accountBalanceCents(ledger,'accounts_payable')`, so the 10% payable is inside `obligations` exactly once; `diversifiedDecommissionLiabilityCents` is reported for observation only and is not added again | source-verified |
| Crop NAV removal | growing-crop NAV reads `cropStand`; conversion refuses a live crop and sets `energyUse`, so the field contributes 0 crop NAV and the structure is counted once in `structures` | source-verified |
| `energyCapacityFactor` in NAV | **not** called by `computeNav`; the structure's resale/condition write-down uses the same `condition/100` factor. Coupling is indirect (**SO-02**, Low) | source-verified |
| Forced liquidation | `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5` applied to the structures bucket in `forcedLiquidationNav` (`scoring.ts:1166`, `:1000`) | source-verified |
| Power-continuity bucket | `powerContinuityCents` prices `automationCapitalCents` against `power.availabilityFactor` only when `enablePowerAvailabilityBucket` is set (`scoring.ts:710-716`); it does not touch energy-site structures, so no double credit | source-verified |
| Invariant | `assertDiversifiedState` rejects a negative `decommissionLiabilityCents`; `assertNavBreakdownReconciles` keeps parts summing to the whole | source-verified |

## Reconciliation of the first-year NAV delta (source arithmetic, 1 acre)

`energyNavDeltaCentsPerAcre(solar)` =
`resale(0.6 × 900,000 = 540,000) + annualRevenue(120,000) − capital(900,000) −
decommission(90,000)` = **−330,000¢/acre**.

The liabilities/receivables are counted once: structure resale (+540,000 in
structures), cash outflow (−900,000), payable (−90,000 in obligations), and
first-year metered revenue (+≈119,136) reconcile to roughly −330,000¢ at the
Ames anchor after year one.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Resale basis is 60% of capital and lands in structures NAV | source-verified | `diversified-enterprises.ts:295`, `scoring.ts:884-891` |
| Decommission liability (10%) reaches obligations exactly once | source-verified | `diversified-enterprises.ts:936-948`, `scoring.ts:1666-1700` |
| Condition reduces structure NAV once through the canonical write | source-verified | `scoring.ts:454-485`, `:522` |
| Converted field carries no crop NAV and no double-counted structure | source-verified | `convertFieldToEnergy` crop guard; `scoring.ts:904-905` |
| `energyCapacityFactor` is not directly used by NAV | source-verified | `scoring.ts` search (only `uptimeConditionAdjustment` uses it) → **SO-02** |
| Power continuity bucket is priced separately (no double credit) | source-verified | `scoring.ts:710-716` |

## Outcome

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Outcome: **NAV, resale, decommission and crop removal implemented once**;
  one Low open finding (SO-02)

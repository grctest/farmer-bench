# 07 — NAV, decommission and resale

## Stage verdict

**Fully functional** (source-verified). Resale share, decommission liability,
NAV valuation and retirement proceeds all reconcile once. There is no
double-count between the structure NAV and the crop NAV (the field cannot carry
a crop stand when converted), and the opt-in power-continuity bucket is priced
only on automation capital, not on the energy site.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Resale share | `DIVERSIFIED_RESALE_SHARE = 0.6`; structure `resaleValueCents = round(capital × 0.6)` | source-verified |
| Decommission liability | `DIVERSIFIED_DECOMMISSION_SHARE = 0.1`; `site.decommissionLiabilityCents = round(capital × 0.1)` | source-verified |
| Liability on balance sheet | ledger credit `accounts_payable` (debit `losses`) at conversion; NAV obligations include `accounts_payable` via `outstandingObligationsCents` | source-verified |
| Structure NAV | `scoring.ts#structureNavBasisCents` + `structureWriteDownCents` value `resaleValueCents` (full basis when stamped) | source-verified |
| Export receivable | `scoring.ts:908` adds `powerExportQuoteCents(state).creditCents` to receivables | source-verified |
| Once-only discharge | `retireDiversifiedEnterprise` uses `decommissionDischargeOnceKey`; pays `min(liability, payable)`; clears `energySites` and `field.energyUse`; removes structures | source-verified |
| Resale realized | retirement proceeds = `diversifiedDisposalProceedsCents` = structure `resaleValueCents` | source-verified |
| `energyCapacityFactor` once | used in settlement and condition projection; never in NAV as a second adjustment | source-verified |
| Power-continuity bucket | `applyPowerAvailabilityBucket` writes `power.availabilityFactor`; priced in `environmentalQualityBreakdown` against automation capital only (scoring.ts:714) | source-verified |
| Committed tests | `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts` (retiring pays the liability from cash; season NAV non-destructive; resale pays cash) | committed-artifact |

## Fixed-seed arithmetic

One wind acre at `wind-audit-2026` year 0, neutral:

| Item | Cents |
|---|---:|
| Capital outlay | −1,400,000 |
| Decommission liability | −140,000 |
| Structure NAV (resale basis) | +840,000 |
| Metered settlement + export (13,120 kWh × 8¢) | +104,960 |
| **365-day NAV change** | **−595,040** |

Because the structures bucket holds 60% of the capital outlay while the payable
holds 10%, a fresh conversion is immediately NAV-destructive (−700,000¢ before
settlement). Retiring it pays the 140,000¢ payable from cash and realizes the
840,000¢ resale; total loss is 700,000¢. No path mints cash.

## Trace

`tick.ts#runTick` carries `state.structures`, `ledger` and
`extendedSystems.diversified` forward unchanged unless a system mutates them;
`assertStateInvariants` calls `assertDiversifiedState` on Night close
(invariants.ts:157).

`scoring.ts#computeNav` / `computeDetailedNav`:
- structures: `structureNavBasisCents` (resale) with condition write-down;
- receivables: `exportReceivableCents`;
- obligations: `outstandingObligationsCents` (includes `accounts_payable`).

`retire_enterprise` (diversification order 137) → `retireDiversifiedEnterprise`
→ sale/liability settlement and seam clearing.

## Gaps

- **EN-WIN-07 (Low)**: the energy site's NAV carries the resale basis
  (`0.6 × capital`), not a discounted cash flow keyed to
  `energyCapacityFactor`; the capacity factor only appears in settlement and
  observation. There is also no prospective regime wind multiplier displayed
  before settlement.

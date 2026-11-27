# Night settlement

`lat.md/finance-night.md` documents a fixed, hash-ordered sequence of Night passes; `lat.md/finance.md#Night settlement` says subsystem order is part of run identity.

## Intent and traced reality

`src/farmbench/engine/finance-system.ts#createFinanceSystem` (:72) composes the Night pipeline at :95-120 in this order: community complaints → financial lifecycles → structures wear → household draw → insurance billing → payroll penalty → insurance settlement → tax audit → lease rent → patronage → theft → grant receipts → inspection lottery → disposal compounding → CRP rental → machinery lease → property tax → upkeep reserve → status notices → interest accrual → settlement sweeps → covenants → consultation → manure storage → market rhythm. Each pass is its own module (e.g. `finance/household-night.ts#householdDrawNight` :32, `finance/insurance-night.ts#insuranceBillingNight` :25 / `#insuranceSettlementNight` :86, `finance/payroll-night.ts#payrollPenaltyNight` :15, `finance/tax-audit-night.ts#taxAuditNight` :18, `finance/obligations-night.ts#leaseRentNight` :277 / `#propertyTaxNight` :381 / `#upkeepReserveNight` :427, `finance/lending-night.ts#interestAccrualNight` :47 / `#settlementSweepsNight` :72 / `#covenantsNight` :99).

`lat.md/finance.md#Obligations, tax, and bankruptcy` says `bankruptcyReason` is the shared terminal gate; `lat.md/scoring.md#NAV and outcomes` says scoring reads these balances.

## Observed results (seed 1)

949 ledger postings over the year, by memo:

| Memo | Count | Reading |
|---|---|---|
| `Nightly household draw` | 365 | once per Night, as documented (`household-night.ts:32`) |
| `Upkeep reserve` | 365 | once per Night, a real `repairs`/`cash` posting (`obligations-night.ts:443-467`) |
| `Coop bedding` | 216 | livestock litter draw; conditional, not 365 (`livestock-nutrition.ts:650`, `livestock.ts:306`) |
| `Lease rent home_place_40` | 2 | twice in the year, not nightly (`obligations-night.ts:277`) |
| `Opening balance` | 1 | opening only |

No insurance-premium, payroll, property-tax, tax-payment, interest, settlement-sweep or upkeep-debt posting appears anywhere in the no-op ledger. Those passes are conditional: the opening farm has no insurance policies, no hired workers, no term debt and no due tax liability, so they correctly post nothing. This is expected for the control, but it means the prompt's "insurance premia, payroll, tax, obligations, upkeep debt and interest post exactly once per night" is **not** demonstrated by a no-op run — only household draw and the upkeep reserve are.

389 notices were emitted, dominated by 365 `WELLBEING_STATUS` notices from the owner-only night pass (`src/farmbench/engine/labor-system.ts:432`), confirming the Wave A fixed behavior that night domains run without `state.labour`. Four `ESTIMATED_TAX_PAYMENT_DUE` notices appear without a cash tax posting. No duplicate-notice invariant crash occurred (`src/farmbench/core/ids.ts#uniqueNoticeId`).

A mid-season observation sample (day 100 evening) showed `activity.postings: 0` even though the ledger contained that day's `Nightly household draw` and `Upkeep reserve` postings: `src/farmbench/engine/observe.ts#buildObservation` filters postings to the *current* year/day (:785-802), so Night postings stamped on the Night tick fall outside the interactive-phase observation. The postings are real and verifiable in the ledger, but an agent reading observations at morning/afternoon/evening does not see them in `activity.postings`.

## Classification: **Partial**

The fixed Night composer and its order are guarded and run 365 times. The specific money movements the prompt lists are conditional and most never fire for a do-nothing farm; "exactly once per night" holds only for household draw and upkeep reserve. The observation layer also hides same-day Night postings from interactive phases.

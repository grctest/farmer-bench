# Stage 6 — Cash interplay (prepaid inputs, payable wall, operating-line interest, inventory carrying cost vs narrative)

**Stage verdict: Partially functional.** Prepaid input cash is posted correctly and carried in NAV; operating-line interest and the new bounded inventory carry charge are real Night postings. The payable wall (`upcomingObligationItems`) aggregates many obligations but omits `input_delivery` (F-07, Medium), so incoming prepaid deliveries are not represented there. Note the nuance: input orders are **prepaid** (cash already debited), so including them as a future cash obligation would double-count; the right fix is a dedicated incoming/exposure slice, not a payable line.

## Gate assessment

| Gate | Status | Evidence (class) |
|---|---|---|
| Exposed | Pass — `get_upcoming_obligations`, `get_cash_flow`/`project_cash_flow`, `get_balance_sheet` published in finance domain; `cashFlow` in every observation. | source-verified `lat.md/tool-catalog.md:50`; `lat.md/finance.md:63` |
| Reachable | Pass — read-only, phase-appropriate, no prerequisite beyond farm existence. | source-verified |
| Executed | Pass — `upcomingObligationItems` compiles scheduled payables, loans, premiums, lease rent, wages, property tax; `interestAccrualNight`, `inventoryCarryChargeNight` post each Night. | source-verified `obligations-night.ts#upcomingObligationItems:66-`; `finance-system.ts:182,188` |
| Effective | **Partial** — interest accrues on debt and inventory carry debits cash under active shocks; but `input_delivery` is absent from `PAYABLE_SCHEDULED_KINDS`, so the wall/alert does not reflect in-transit prepaid deliveries (F-07). | source-verified `obligations-night.ts:52-57,126-138` |
| Observable/recoverable | Pass — high-severity `finance` alert when payables exceed cash; `inputOrdersInTransitCents` exposed through `inputMarketExtras`; `get_input_market` shows `inTransit`/`etaTick`; COD rejection is specific (`COD_REQUIRED`). | source-verified `lat.md/finance.md:63`; `input-market.ts#inputOrdersInTransitCents:1142-1146` |
| Settled/durable | Pass — `postLedgerEntry` enforces balanced entries and monotonic `POST-` ids; carry charge uses once-per-night balanced entry; `accountBalanceCents(ledger,'cash')` keeps finance cash authoritative in most paths. | source-verified `ledger.ts:150,270,418`; `finance-system.ts:83-107` |
| Repeatable/economical | Pass — interest and carry are deterministic, bounded and once-per-tick; no inventory-only hidden fee beyond the modeled carry. | source-verified |

## Complete trace

- **Public tool / exact schema:** `get_upcoming_obligations`, `project_cash_flow`, `get_balance_sheet`, `get_cash_flow_statement` in `financeToolEntries` (`tools/registry/finance.ts`/`finance-tax.ts` per `lat.md/tool-catalog.md:50,52`); read-only, fallback schema; `cashFlow` is embedded in `buildObservation` (`observe.ts#buildObservation:4071-4082`).
- **Registration / availability:** finance tools in `TOOL_REGISTRY`; finance tick system registered in standard (`systems.ts:204-218`).
- **Prepaid input posting:** `placeInputOrder` debits `prepaid_expenses`, credits `cash` for `costCents` (`input-market.ts:921-933`); at delivery the mirror `inventory`/`prepaid_expenses` posts (`:1078-1094`); `inputOrdersInTransitCents` sums prepaid scheduled `input_delivery` amounts (`:1142-1146`). No double charge.
- **Payable wall:** `PAYABLE_SCHEDULED_KINDS = {contractor_booking, lease_payment, coop_capital_call, CROP_SHARE_KIND}` (`obligations-night.ts:52-57`); the scheduled loop filters on that set (`:126-138`). `input_delivery` is absent → F-07. Fuel `fuel_delivery` is also prepaid and likewise absent (consistent with prepayment, but no incoming slice either).
- **Operating-line interest:** `accrueInterest(state, annualRateBps, days, clock)` compounds debt in place and posts balanced `interest`/`accrued_interest` (`finance.ts:389-432`); rates derive from `DEFAULT_PRIME_PCT = 8.0` through `creditRateBps`/`creditRatePct` (`credit.ts:357-375,893,909`), gated by `creditDecision` (`:385-`) with duplicate-disbursement protection. Nightly interest hook `interestAccrualNight` in `finance-system.ts:182`.
- **Inventory carrying cost (real, not narrative):** `INVENTORY_CARRY_RATE_PER_DAY = 0.0001` and `INVENTORY_CARRY_MAX_CENTS_PER_NIGHT = 100_000` (`finance-system.ts:59-60`); `inventoryCarryChargeNight` applies only while any `supplyShocks.records` item has `status === 'active'`, charges `max(1, round(lot.valueCents*rate))` per positive lot, caps the total, posts balanced `storage`/`cash`, and refreshes `finance.cashCents` from the ledger (`:62-108`); wired at `:188` and observed by `covenantsNight` at `:192`. **IB-02 resolved.**
- **Observation:** finance alert when payables exceed cash (`lat.md/finance.md:63`); `get_observation` includes `cashFlow`, deadlines, notices (`observe.ts:4013-4082`); the F-07 friction is in the wall's composition, not its visibility mechanism.
- **Ledger / NAV:** `postLedgerEntry` validates balanced debit=credit, monotonic POST ids, refuses closed ledger (`ledger.ts:150-`); NAV includes `prepaid_expenses`, inventory and liabilities (`scoring.ts:765-814,1922`); `computeDetailedNav` at `scoring.ts:1922`.
- **Invariants:** `assertFinance` and ledger invariants (`invariants.ts:136,172`), advanced-systems seam checks (`invariants-advanced-systems.ts:309-325`); no invariant ties the payable wall to scheduled `input_delivery`.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Inputs are prepaid once and reclassified to inventory at delivery | `input-market.ts:921-933,1078-1094` | source-verified |
| Interest accrues from prime-derived rate on debt | `finance.ts#accrueInterest:389-432`; `credit.ts:357-375,893,909` | source-verified |
| Bounded inventory carry posts Nightly under active shocks (IB-02 resolved) | `finance-system.ts:59-60,62-108,188,192` | source-verified |
| Payable wall omits `input_delivery` (F-07) | `obligations-night.ts:52-57,126-138` | source-verified |
| In-transit prepaid exposure is separately observable | `input-market.ts#inputOrdersInTransitCents:1142-1146`; `lat.md/marketing-channels.md:115,121` | source-verified |
| Cash/ledger agreement and NAV settlement | `ledger.ts:150,418`; `scoring.ts:765-814,1922` | source-verified |
| No runtime probe | operator prohibition | not re-probed |

## Findings raised here

- **F-07 (Medium)** — `input_delivery` absent from the payable wall; fix/regressions in `findings-and-fixes.md`. F-05 (pump cash by subtraction) is cross-listed here because it touches cash/ledger agreement.

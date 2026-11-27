# Night settlement

The Night composer runs its fixed passes nightly; in a no-op farm most passes are correctly conditional no-ops that the observation does not disclose.

- **S** `src/farmbench/engine/finance-system.ts#createFinanceSystem` (`:89`) sequences `householdDrawNight` (`:121`), `insuranceBillingNight` (`:122`), `payrollPenaltyNight` (`:123`), `insuranceSettlementNight` (`:124`), tax audit (`:126`/`:131`), obligations and `upkeepReserveNight` (`:140`) in fixed historical order (`lat.md/finance-night.md`).
- **S** `src/farmbench/engine/finance/obligations-night.ts#upkeepReserveNight` (`:496`) posts the upkeep reserve every night and gates deferred-debt accrual on `realism_v1` (`:538–543`).
- **R** after a full 1,460-tick no-o.p. dispatcher season: `workOrders:0`, `cashCents:9,038,311`, `notices:1311`, `bankruptcyReason:null`; `buildObservation(...).activity.postings.length === 0` at the terminal observation even though Night postings occurred — the postings view is keyed to the current phase, not the last Night close. Finding NP-3 (Medium).
- **S** insurance/premium, payroll, tax, interest and settlement passes have no liability in a control farm, so zero postings from them is expected; an audit view labelling them `not_applicable` would make the control unambiguous.

Verdict: settlement runs; observability of the settlement is the gap.

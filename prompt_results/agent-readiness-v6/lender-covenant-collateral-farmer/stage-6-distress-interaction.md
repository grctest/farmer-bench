# Stage 6: Distress interaction — lender-covenant collateral farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

`request_emergency_micro`, `record_returned_payment`, `clear_supplier_hold`, `record_credit_denial`; caps, period interest, rating events, supplier holds, overdraft distress, denial provenance and government-credit unlock authority.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | Emergency micro and distress tools in `finance-credit.ts` / `finance.ts` | source-verified |
| Provider schema / fallback | `amountCents`, `vendorId`, `reason`, `denialId` keys registered | source-verified |
| Dispatcher validation | Emergency principal bounded; returned-payment id must exist | source-verified |
| Handler | `credit.ts#applyOverdraftDistress`, `#applyRatingEvent`, `#commercialDenialOnRecord`; `finance.ts#settleDueCreditDisbursements` | source-verified |
| Engine mutation | Distress applies period interest and rating events once; supplier holds persist on state | source-verified |
| Scheduler / Night caller | `finance/lending-night.ts` calls `applyOverdraftDistress` and settlement passes | source-verified |
| Persisted state / invariants | Denial marker/loan ids unique; `assertStateInvariants` | source-verified |
| Observation / alert | Denial provenance and holds surfaced in credit status and observation | source-verified |
| Ledger / NAV / scoring | Interest and fees post once; debt and NAV reflect unpaid balances | source-verified |

## Positive path

A returned payment triggers a bounded rating event and supplier hold, and clearing the hold restores access once the obligation is settled.

## Negative / guard path

A caller-created denial cannot fabricate government-credit unlock; denial provenance is engine-derived.

## Exact source citations

- `src/farmbench/engine/credit.ts#applyOverdraftDistress`, `#applyRatingEvent`, `#commercialDenialOnRecord`, `#creditDecision`
- `src/farmbench/engine/finance.ts#settleDueCreditDisbursements`
- `src/farmbench/engine/finance/lending-night.ts`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage.

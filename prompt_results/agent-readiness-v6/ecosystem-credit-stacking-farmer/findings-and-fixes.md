# Findings and fixes - ecosystem-credit stacking farmer

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

Ranked: Critical, High, Medium, Low.

## F101-02 - Clawback can drive cash negative, and years-held ignores the day offset

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/programs.ts` `cancel_ecosystem_enrollment` (`1208-1249`), `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback`, `#ecosystemYearsHeld`
- **Why:** the clawback ledger entry debits `fines` and credits `cash` for the full `clawbackCents` without checking available cash or carrying a payable (`programs.ts:1232-1249`). Other fine paths cap the cash payment and book the remainder to `accounts_payable` (e.g. `certifications.ts:600-624`, `transfers-night.ts:344-386`). Also `yearsHeld` is `yearIndex - startedYearIndex` (`programs.ts:1208-1211`), ignoring the day-of-year adjustment that `ecosystemYearsHeld` applies (`ecosystem-markets.ts:826-833`), so the permanence test can differ depending on which path is used.
- **Exact fix:** Use `ecosystemYearsHeld(record, state.clock)` for `yearsHeld`, and split the clawback like the other fine paths: pay `min(max(0, cash), clawback)` from cash and credit the remainder to `accounts_payable`.
- **Positive regression scenario:** verify a record, set cash below the clawback, cancel; assert cash never goes negative and the unpaid remainder appears in `accounts_payable`.
- **Negative regression scenario:** cancel one day before the permanence anniversary with a day-adjusted yearsHeld; assert the permanence breach is applied consistently with `ecosystemPendingClawbackCents`.

## F101-03 - Cancellation reports success even when the record is not cancelled

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/programs.ts` `cancel_ecosystem_enrollment`
- **Why:** the tool always returns `code: 'OK'` and `cancelled: true` (`programs.ts:1268-1275`), but `cancelEcosystemEnrollmentRecord` leaves the record `verified` with its credits intact when there is no permanence breach and `reversalPct` is 0 (`ecosystem-markets.ts:612-620,807-810`). The reported result disagrees with the persisted state.
- **Exact fix:** set `cancelled: cancellation.record.status === 'cancelled'` and return a distinct code (e.g. `NOTHING_TO_CANCEL`) when the record remains verified.
- **Positive regression scenario:** cancel a record with a permanence breach; assert `cancelled: true` and the record is `cancelled`.
- **Negative regression scenario:** cancel a record held past permanence with no reversal; assert `cancelled: false` and the record stays verified.

## Resolved / not findings

- **Prior F101-01 resolved:** the three practices now require distinct actions (`catalog/ecosystem-markets.ts:20-26`).
- `ecosystemEvidenceValid` is state-bound on the live verify path (`ecosystem-markets.ts:217-225`).
- Payment uses the program price only (`ecosystem-markets.ts:761-769`).
- Cross-program duplicate is blocked per field-year (`ecosystem-markets.ts:287-298,534-547`).

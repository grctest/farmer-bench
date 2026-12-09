# Findings and fixes - ecosystem-credit stacking farmer

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

Ranked: Critical, High, Medium, Low.

## F101-02 (Medium -> High) - Clawback can drive cash negative, and years-held ignores the day offset

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/programs.ts` `cancel_ecosystem_enrollment` (`1208-1249`), `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback`, `#ecosystemYearsHeld`
- **Why:** the clawback ledger entry debits `fines` and credits `cash` for the full `clawbackCents` without checking available cash or carrying a payable (`programs.ts:1232-1249`). Other fine paths cap the cash payment and book the remainder to `accounts_payable` (e.g. `certifications.ts:600-624`, `transfers-night.ts:344-386`). Also `yearsHeld` is `yearIndex - startedYearIndex` (`programs.ts:1208-1211`), ignoring the day-of-year adjustment that `ecosystemYearsHeld` applies (`ecosystem-markets.ts:826-833`), so the permanence test can differ depending on which path is used.
- **Exact fix:** Use `ecosystemYearsHeld(record, state.clock)` for `yearsHeld`, and split the clawback like the other fine paths: pay `min(max(0, cash), clawback)` from cash and credit the remainder to `accounts_payable`.
- **Positive regression scenario:** verify a record, set cash below the clawback, cancel; assert cash never goes negative and the unpaid remainder appears in `accounts_payable`.
- **Negative regression scenario:** cancel one day before the permanence anniversary with a day-adjusted yearsHeld; assert the permanence breach is applied consistently with `ecosystemPendingClawbackCents`.
- **Re-verified:** the clawback still posts the full amount to `fines`/`cash` with no cash cap or payable (`programs.ts:1232-1249`), and the handler still computes `yearsHeld = max(0, yearIndex - startedYearIndex)` (`programs.ts:1208-1211`) while the status tool previews `ecosystemPendingClawbackCents` with the day-adjusted `ecosystemYearsHeld` (`advanced-systems.ts:273-276`; `ecosystem-markets.ts:826-847`). (source-verified)
- **Severity re-grade (Medium -> High):** the day-offset mismatch is economically exploitable, not just inconsistent. Cancelling on a day before the start anniversary makes the handler see one more year held than the preview does: a permanence breach that `get_ecosystem_markets` reports as pending is not charged, the record stays `verified` with its credits, and the 2x clawback is avoided. The cash-negative half is a consistency issue (the tool description says the clawback is "paid from cash"), so it alone would stay Medium; the exploit carries the High.
- **Fix assessment:** **Needs improvement.** `ecosystemYearsHeld` is currently private (`ecosystem-markets.ts:826`), so the fix requires exporting it (or moving the year math into `ecosystemPermanenceClawback` itself so every caller is correct by construction - preferred, because `ecosystemPendingClawbackCents` and the cancel handler then cannot drift again). The payable split is optional if cash-negative is intended; if applied, mirror `certifications.ts:592-626` exactly.

## F101-03 - Cancellation reports success even when the record is not cancelled

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/programs.ts` `cancel_ecosystem_enrollment`
- **Why:** the tool always returns `code: 'OK'` and `cancelled: true` (`programs.ts:1268-1275`), but `cancelEcosystemEnrollmentRecord` leaves the record `verified` with its credits intact when there is no permanence breach and `reversalPct` is 0 (`ecosystem-markets.ts:612-620,807-810`). The reported result disagrees with the persisted state.
- **Exact fix:** set `cancelled: cancellation.record.status === 'cancelled'` and return a distinct code (e.g. `NOTHING_TO_CANCEL`) when the record remains verified.
- **Positive regression scenario:** cancel a record with a permanence breach; assert `cancelled: true` and the record is `cancelled`.
- **Negative regression scenario:** cancel a record held past permanence with no reversal; assert `cancelled: false` and the record stays verified.
- **Re-verified:** the tool still returns `code: 'OK'` and `cancelled: true` unconditionally (`programs.ts:1268-1284`), while `cancelEcosystemEnrollmentRecord` keeps the original status when the clawback is not a cancellation (`ecosystem-markets.ts:610-620`). (source-verified)
- **Fix assessment:** **Valid as written** - return the persisted status, and use a distinct code such as `NOTHING_TO_CANCEL`.

## Resolved / not findings

- **Prior F101-01 resolved:** the three practices now require distinct actions (`catalog/ecosystem-markets.ts:20-26`: `cover_crop: ['plant']`, `nutrient_management: ['fertilize']`, `habitat_strip: ['plant','terminate']`). The scenario prompt's "Still open (High): F101-01" note is stale; current source confirms the fix. (source-verified)
- `ecosystemEvidenceValid` is state-bound on the live verify path (`ecosystem-markets.ts:217-225`).
- Payment uses the program price only (`ecosystem-markets.ts:761-769`).
- Cross-program duplicate is blocked per field-year (`ecosystem-markets.ts:287-298,534-547`).

## Enhancement pass summary

- F101-02: Corrected - both halves reproduced, severity re-graded Medium -> High because the day-offset mismatch lets an agent avoid a pending 2x clawback while keeping the credits. Fix: needs improvement (make the year math shared inside `ecosystemPermanenceClawback`).
- F101-03: Confirmed at `programs.ts:1268-1284` vs `ecosystem-markets.ts:610-620`. Fix: valid as written.
- F101-01 (prior lead): Confirmed resolved at `catalog/ecosystem-markets.ts:20-26`; not counted as a new finding.
- Counts: confirmed 1, corrected 1, invalidated 0, superseded 0, needs-runtime 0, new 0.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ECO-CLAWBACK` - Eco clawback caps at cash, accrues payable, day-adjusted years-held. Source: `engine/ecosystem-markets.ts; tools/registry/programs.ts; engine/land-enterprises.ts`. Test: `tests/unit/engine/enh-eco-clawback.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->

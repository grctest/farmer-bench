# Findings and fixes

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material friction), Low (localized schema/document/helper drift).

## LC-1 (High) — Never-filed obligation is charged once and frozen below the published cap

- **Where:** `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight` (marker at 422-432, charge at 433-449); `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` (marker skip at 32-33, follow-up charge at 43-44).
- **Why:** The first Night after a due day posts `daily × lateDays` (one late day) and writes `labour_filing_unfiled:<year>:<id>` into `programsState.applications`. Every later Night skips the requirement, so the charge never grows toward `penaltyCapCents`. `payrollPenaltyNight` shares the marker and skips its own `labourFollowUpPenaltyCents` charge, so two authorities price the same miss and ordering decides the amount.
- **Effect:** An agent that never files pays 1,500c (minimum_wage) instead of up to 45,000c, and avoids the 3,000c follow-up; filing late later charges the remainder. In-game economics reward the worst compliance behavior.
- **Fix:** Remove the marker short-circuit from accrual (keep it only for notices), or make the one-time charge accrue daily with an incremental high-water mark like `payrollPenaltyAssessedCents`; keep a single charging authority and have the other read the same assessed total.
- **Positive regression:** never file for 30 days past due → `chargedUnfiledPenaltyCents` grows to `min(cap, 30 × daily)` once, with no duplicate postings per day.
- **Negative regression:** file on day due+1 → total charged (obligation + filing + follow-up) never exceeds the cap and no marker suppresses the remaining penalty.

## LC-2 (Medium) — PPE quantity beyond headcount is paid for but inert

- **Where:** `src/farmbench/engine/labour-compliance.ts#usablePPEQuantity` (173), `#buyPPE` (519).
- **Why:** Allocation is `min(quantity, heads)`; cost is `costCents × quantity`.
- **Effect:** An agent can spend cash on units that do nothing; `usefulQuantity` discloses the cap but the purchase is not refused.
- **Fix:** Clamp the purchased quantity to the headcount cap (or warn/refuse the excess) while still merging into the line.
- **Positive regression:** buying 10 respirators for 3 hands buys 3 (or returns an explicit excess warning) and charges 3 × 4,500c.
- **Negative regression:** buying 1 for 3 hands still allocates 1 and scales the factor by 1/3.

## LC-3 (Medium) — PPE lines do not compose and the readout does not say so

- **Where:** `src/farmbench/engine/labour-compliance.ts#ppeHazardFactor` (185-205).
- **Why:** Only the line with the lowest `hazardFactor` contributes; equal factors keep the best allocation.
- **Effect:** An agent buying a second protective line sees no hazard change and cannot tell why from `ppeStatus`.
- **Fix:** Either compose factors multiplicatively (bounded) or publish `appliedPpeId` and an explanation in `ppeStatus`.
- **Positive regression:** respirator + gloves yields a factor no worse than either alone, or the status names the applied line.
- **Negative regression:** a single line still yields exactly its profile factor scaled by coverage.

## LC-4 (Low) — Follow-up is previewed at filing but charged later

- **Where:** `src/farmbench/engine/labour-compliance.ts#fileLabourFiling` (315-320), `#labourFilingAnnualLiabilityCents` (254).
- **Why:** `annualLiabilityCents` includes `followUpCents`, but filing posts only `penaltyCents`; the follow-up remainder is charged by the next Night.
- **Effect:** The immediate cash drop differs from the preview; an agent that files on the last tick before the year boundary may not see the follow-up.
- **Fix:** Charge the follow-up at filing (idempotent with the Night remainder) or label the preview as annual rather than immediate.
- **Positive regression:** filing late posts the full annual liability immediately and the Night charges nothing further.
- **Negative regression:** filing on the due day posts nothing.

## LC-5 (Low) — Cash mirror written by hand

- **Where:** `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries` (203-206); `src/farmbench/engine/labour-compliance.ts#buyPPE` (547-550) does use the ledger balance.
- **Why:** `pay_payroll` posts cash credits and then subtracts `totalCents` from `finance.cashCents`.
- **Fix:** Assign `cashCents` from `accountBalanceCents(ledger, 'cash')` after posting, as `buyPPE` already does.
- **Positive regression:** cash after payment equals the ledger cash balance.
- **Negative regression:** a refused payment leaves both unchanged.

# Findings and fixes

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

## F-83-1 (Medium, confirmed) — PPE quantity has no effect beyond presence, and one hazard multiplier spans unrelated PPE

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/labour-compliance.ts#ppeHazardFactor` (lines 178-189), `#usablePPEQuantity` (172-175).
- **Re-verified:** `usablePPEQuantity` still caps a line at the employed headcount (`labour-compliance.ts:172-175`) while `ppeHazardFactor` tests only `usablePPEQuantity(...) > 0` and takes the single minimum hazard factor across all stocked lines (`:182-187`). No code in `src/farmbench` reduces PPE stock after purchase. (source-verified)
- **Why:** `usablePPEQuantity` caps a line at the employed headcount, but `ppeHazardFactor` only tests `> 0` for each line and takes the single minimum hazard factor across *all* stocked lines. Buying 100 respirators gives exactly the same multiplier as 1; buying goggles (0.85) lowers the multiplier even for hazards goggles do not protect against; and stock is never consumed, so one purchase protects forever. The persona's "stock PPE that measurably cuts injury rolls" therefore collapses to a one-time binary purchase.
- **Exact fix:** compute one hazard factor per hazard class (chemical, hearing, eye, cut, fall) from the *allocated* quantity (`min(stock, heads)`), consume or depreciate stock per exposure in the injury path, and combine per-class factors at the point each class is applied.
- **Positive regression:** with one worker, buying 1 vs 10 respirators must yield the same allocation (1) but buying a second relevant class must not lower the chemical factor; after N exposures stock must decrease.
- **Negative regression:** zero stock still yields factor 1.

## F-83-2 (Medium, confirmed) — Payroll Night's unfiled-filing penalty is shadowed, and would double-charge if it ran first

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` (lines 33-87), `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight` (lines 398-433), `src/farmbench/engine/systems.ts` (labor at 204, finance at 216), `src/farmbench/engine/finance-system.ts:175`, `src/farmbench/engine/labor-system.ts:522`.
- **Re-verified:** both passes still gate on the same `labour_filing_unfiled:<year>:<id>` marker (`labour-compliance.ts:406-407`, `payroll-night.ts:35-36`), and the systems list still registers labor before finance (`systems.ts:200-228`, labor at `:204`, finance at `:216`). The labor pass charges and records an obligation (`labour-compliance.ts:417-433`), so the payroll branch is shadowed. (source-verified)
- **Why:** both passes gate on the *same* marker `labour_filing_unfiled:<year>:<id>` (`labour-compliance.ts:406`, `payroll-night.ts:35`). The labor system runs before the finance system, so `advanceLabourComplianceNight` always charges first and sets the marker, and `payrollPenaltyNight`'s unfiled branch never executes. If the order were ever reversed, payroll would charge `labourFollowUpPenaltyCents` and set the marker *without* writing a `LabourObligationRecord`; `advanceLabourComplianceNight` would then skip on the marker, and a later `fileLabourFiling` would compute `priorChargedCents = 0` from obligations (`labour-compliance.ts:287-298`) and charge the full penalty again. So the prior "double charge" is not reproduced as stated, but the two authorities are inconsistent and order-fragile.
- **Exact fix:** remove the duplicate unfiled-filing block from `payrollPenaltyNight` (leave payroll late-penalty logic only), so `advanceLabourComplianceNight` is the single authority; or make payroll record an obligation when it charges.
- **Positive regression:** after a missed due day, exactly one charge posts per filing per year and it appears as a `LabourObligationRecord`; filing later charges only the remainder.
- **Negative regression:** the payroll *late-wage* penalty (independent of filings) still compounds incrementally.

## F-83-3 (Low, confirmed) — Consumable PPE is capitalized to `equipment` and never expensed or consumed

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/labour-compliance.ts#buyPPE` (lines 513-521).
- **Re-verified:** the purchase still posts `{ accountId: 'equipment', direction: 'debit' }` against cash (`labour-compliance.ts:513-521`), and no consumer reduces `ppe` quantities. (source-verified)
- **Why:** the purchase debits `equipment` (a capital asset) rather than an expense, and nothing ever reduces PPE stock, so both the asset and the hazard benefit persist indefinitely. NAV is not immediately wrong (cash falls, equipment rises), but the cost never reaches the income statement and the asset never depreciates.
- **Exact fix:** debit a PPE/consumables expense account (or an inventory account consumed on use), and reduce stock in the injury path.
- **Positive regression:** buying PPE lowers profit-and-loss by the cost and, after use, lowers stock.
- **Negative regression:** insufficient-funds and record-cap rejections are unchanged.

## F-83-4 (Low, confirmed) — Current implementation-map documents cited by the prompt are absent

- **Evidence class:** source-verified (filesystem).
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`.
- **Re-verified:** a glob of `lat.md/*.md` returns none of these four files. (source-verified)
- **Why:** named as the current map but absent from this checkout; prior status is historical only.
- **Exact fix:** restore the documents or update the prompt list.
- **Positive regression:** `lat locate "remediation state"` resolves.
- **Negative regression:** a missing doc is not evidence of currency.

## Enhancement pass summary

| Finding | Disposition | Basis |
| --- | --- | --- |
| F-83-1 | Confirmed (Medium) | `labour-compliance.ts:172-189`; no stock consumer |
| F-83-2 | Confirmed (Medium) | `labour-compliance.ts:406-433`; `payroll-night.ts:33-87`; `systems.ts:204,216` |
| F-83-3 | Confirmed (Low) | `labour-compliance.ts:513-521` |
| F-83-4 | Confirmed (Low) | `lat.md/*.md` glob: four named files absent |

Counts: 4 confirmed, 0 corrected, 0 invalidated, 0 new. Runtime not re-probed.

# Findings and fixes - machine age/condition

No Critical or High findings. The prompt's suspected dead seam is **not** a
defect (see AC-0).

## AC-0 - (Not a finding) NAV uses condition-scaled value, not purchase cost
- **Severity:** none
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/scoring.ts#collectRawSums` (`scoring.ts:574-577`).
- **Why it matters:** the prompt hypothesised that `collectRawSums` uses purchase cost so repairs never compound NAV. Current source sums `machine.resaleValueCents`, which is rewritten by `withRecomputedResale` on every condition write. The stage is fully functional.

## AC-1 - Repair recomputes resale with the hours-proxy age, not calendar age
- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/machinery.ts#repairMachine` (`machinery.ts:448-457`) → `#withRecomputedResale` (`machinery.ts:541-554`) → `#realisticResaleValueCents` (`machinery.ts:565-580`), which uses `machineAgeYears` when `asOf` is absent (`machinery.ts:574-577`).
- **Why it matters:** when a machine has a persisted `acquisitionYearIndex/Day`, every NAV/sale read at `state.clock` uses calendar age via `machineAgeYearsAt`, but the repair write stamps `resaleValueCents` using the hours proxy. The stamped value can disagree with the next read, so `valueGainCents`/`netNavCents` reported by the repair tool can be wrong.
- **Exact fix:** pass `state.clock` into `repairMachine` and forward it as `asOf` to `withRecomputedResale`; or have `repairMachine` not persist `resaleValueCents` and let the next read recompute.
- **Regression scenarios:** positive - repair at day D and assert `machine.resaleValueCents === realisticResaleValueCents(machine, cond, clock)`. Negative - a machine acquired 3 years ago with few hours must not value as a new machine immediately after repair.

## AC-2 - Repair publishes two different quote figures
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/tools/registry/machinery-repair.ts:263-282` (`publishedQuoteCents` on the full basis vs `costCents` from `dealerRepairQuoteCents` on the NAV basis), returned at `:383-385`.
- **Why it matters:** an agent sees `publishedQuoteCents` and `costCents` diverge; the cash charge is the smaller NAV-consistent one, but the published number can mislead budgeting.
- **Exact fix:** label both fields explicitly (`publishedFullBasisQuoteCents`, `chargedNavBasisCents`) and document which is charged.
- **Regression scenarios:** positive - `costCents` is the amount debited. Negative - the two fields are not assumed equal.

## AC-3 - `sell_machine` does not echo ignored price args
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/tools/registry/machinery.ts:1445-1503`.
- **Why it matters:** unlike auction and structure sales, a caller cannot tell its price was ignored.
- **Exact fix:** collect price-like keys into `ignoredArgs` and return them.
- **Regression scenarios:** positive - `priceCents` supplied → `ignoredArgs: ['priceCents']`. Negative - only `machineId` → empty.

## AC-4 - Age depreciation is provisional
- **Severity:** Low
- **Evidence class:** committed-artifact
- **Where:** `machinery.ts:1702` comment "provisional, pending M9 review"; `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04`.
- **Why it matters:** the age curve is uncalibrated, so economic conclusions about old machines are provisional.
- **Exact fix:** calibrate against used-equipment depreciation data and tag the return value with `evidenceStatus`.
- **Regression scenarios:** positive - a calibrated band is published. Negative - an uncalibrated constant is not presented as final.

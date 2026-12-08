# Findings and fixes - machine age/condition

No Critical or High findings. The prompt's suspected dead seam is **not** a
defect (see AC-0).

## AC-0 - (Not a finding) NAV uses condition-scaled value, not purchase cost
- **Severity:** none
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/scoring.ts#collectRawSums` (`scoring.ts:574-577`).
- **Why it matters:** the prompt hypothesised that `collectRawSums` uses purchase cost so repairs never compound NAV. Current source sums `machine.resaleValueCents`, which is rewritten by `withRecomputedResale` on every condition write. The stage is fully functional.
- Re-verified: `scoring.ts:574-577` sums `machine.resaleValueCents`; `machinery.ts:541-554` rewrites it (source-verified). No defect.

## AC-1 (Medium, corrected) - Repair recomputes resale with the hours-proxy age, not calendar age
- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/machinery.ts#repairMachine` (`machinery.ts:448-457`) → `#withRecomputedResale` (`machinery.ts:541-554`) → `#realisticResaleValueCents` (`machinery.ts:565-580`), which uses `machineAgeYears` when `asOf` is absent (`machinery.ts:574-577`).
- **Why it matters:** when a machine has a persisted `acquisitionYearIndex/Day`, every NAV/sale read at `state.clock` uses calendar age via `machineAgeYearsAt`, but the repair write stamps `resaleValueCents` using the hours proxy. The stamped value can disagree with the next read, so `valueGainCents`/`netNavCents` reported by the repair tool can be wrong.
- **Exact fix:** pass `state.clock` into `repairMachine` and forward it as `asOf` to `withRecomputedResale`; or have `repairMachine` not persist `resaleValueCents` and let the next read recompute.
- **Regression scenarios:** positive - repair at day D and assert `machine.resaleValueCents === realisticResaleValueCents(machine, cond, clock)`. Negative - a machine acquired 3 years ago with few hours must not value as a new machine immediately after repair.
- Correction (enhancement pass): two errors. (1) NAV does **not** recompute at `state.clock` - it reads the persisted `machine.resaleValueCents` (`scoring.ts:574-577`); the calendar-age read happens in the sale quote (`machinery.ts:1495,1773-1778`) and the auction (`machinery.ts:1822-1878`). The divergence is therefore between the stamped NAV value and the sale/auction quote, not "every NAV read". (2) The scope is wider than repair: every `withRecomputedResale` caller except one omits `asOf` - `machinery.ts:295` (wear), `:454` (repair), `:2378` (harvest loss), `machinery-system.ts:2588` (cold exposure), `infrastructure-assets.ts:1396`, `crop-completion-harvest.ts:316`, `machinery-configure.ts:564`, `lifecycle-drivers-environmental.ts:1970`; only `events.ts:1029` passes the clock. `repairValueGainCents`/`repairNetNavCents` (`machinery.ts:1066-1090`) also use the hours proxy. Re-verified: `machinery.ts:448-457,541-554,565-580,1727-1758`, `machinery-repair.ts:416-419`, `events.ts:1029` (source-verified).

## AC-2 (Low, corrected) - Repair publishes two different quote figures
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/tools/registry/machinery-repair.ts:263-282` (`publishedQuoteCents` on the full basis vs `costCents` from `dealerRepairQuoteCents` on the NAV basis), returned at `:383-385`.
- **Why it matters:** an agent sees `publishedQuoteCents` and `costCents` diverge; the cash charge is the smaller NAV-consistent one, but the published number can mislead budgeting.
- **Exact fix:** label both fields explicitly (`publishedFullBasisQuoteCents`, `chargedNavBasisCents`) and document which is charged.
- **Regression scenarios:** positive - `costCents` is the amount debited. Negative - the two fields are not assumed equal.
- Correction (enhancement pass): the cited lines are stale. Current: `publishedQuoteCents = repairQuoteCents(fullConditionValueCents(machine), ...)` at `machinery-repair.ts:297-301`, `quotedCents = dealerRepairQuoteCents(...)` at `:302-306`, `costCents` (yard = half) at `:309-312`, both returned at `:414-415`. The defect itself is confirmed (source-verified).

## AC-3 - `sell_machine` does not echo ignored price args
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/tools/registry/machinery.ts:1445-1503`.
- **Why it matters:** unlike auction and structure sales, a caller cannot tell its price was ignored.
- **Exact fix:** collect price-like keys into `ignoredArgs` and return them.
- **Regression scenarios:** positive - `priceCents` supplied → `ignoredArgs: ['priceCents']`. Negative - only `machineId` → empty.
- Re-verified: `tools/registry/machinery.ts:1445-1577` reads only `machineId` and returns no `ignoredArgs` (source-verified). Same defect as MA-6 in 49-machinery-auction-farmer - one shared fix.

## AC-4 - Age depreciation is provisional
- **Severity:** Low
- **Evidence class:** committed-artifact
- **Where:** `machinery.ts:1702` comment "provisional, pending M9 review"; `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04`.
- **Why it matters:** the age curve is uncalibrated, so economic conclusions about old machines are provisional.
- **Exact fix:** calibrate against used-equipment depreciation data and tag the return value with `evidenceStatus`.
- **Regression scenarios:** positive - a calibrated band is published. Negative - an uncalibrated constant is not presented as final.
- Re-verified: comment "Annual age depreciation and its floor (provisional, pending M9 review)" at `machinery.ts:1702-1703`; `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04` at `:1703` (committed-artifact + source-verified). No calibration record found for the constant.

## Enhancement pass summary
- AC-0: Confirmed (no defect) - NAV sums condition-scaled `resaleValueCents`.
- AC-1: Corrected (Medium) - NAV does not recompute at the clock; the asOf omission spans almost every condition write, not only repair.
- AC-2: Corrected (Low) - stale line numbers; defect confirmed.
- AC-3: Confirmed (Low) - no `ignoredArgs` from `sell_machine`.
- AC-4: Confirmed (Low) - provisional, uncalibrated age constant.
- New: none - the auction-side misses in this area are already covered by 49-machinery-auction-farmer (MA-1, MA-2).
- Fix review: AC-1 needs improvement (fix every `withRecomputedResale` caller, not only repair, or derive resale at read time); AC-2 valid; AC-3 valid and identical to 49 MA-6 - apply once; AC-4 valid.
- Counts: 3 confirmed / 2 corrected / 0 invalidated / 0 new.

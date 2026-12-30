# Findings and fixes

Re-derived on 2026-12-28 from the current `src/` and `lat.md/` tree. Evidence class: **source-verified** for every finding. No runtime probe, test, lint, typecheck or `lat check` was run.

Method: each finding was traced from a public tool or Night caller through the engine to persisted state and the ledger. A helper or constant without a live caller was recorded as a capability gap, not an implemented consequence.

---

## Resolved since prior audit

The immediately prior report in this folder was a shallow anchor check only (no behavioral findings). Historical behavioural audits in `prompt_results/` supply the following status:

| Old finding | Status now | Implementing symbol or current gap |
|---|---|---|
| `02-neglect-and-omission-clock` F2 — `NOTICE_TO_COMPLY` fine clock has no live producer | **Still open** | No source writes `NOTICE_TO_COMPLY`; `advanceWasteNightTick` still has only a reader (`waste-system.ts:624`, `#noticeFineCents`, `#noticeToComplyPassed`). Re-verified in gate 1/3/6/9. |
| `02-neglect-and-omission-clock` F1 — missed waste collection is warning-only and non-progressive | **Still open** (no fine added) | `advanceWasteNightTick` emits `COLLECTION_MISSED` + marker but posts no ledger consequence (no `chargeWasteDuty`/`postLedgerEntry`). Re-verified here. |
| `02-neglect-and-omission-clock` F3 — waste dead-stock severity hardcoded / no violation | **Partially open** | `predation.ts#deadStockDisposalGate` now uses `deadStockConditionSeverity({ healthPct })`; `advanceWasteNightTick`'s inspection still uses `deadStockDeadlineHours(0.5)` and never calls `recordViolation`. |
| `02-neglect-and-omission-clock` F4 — deadstock alert gated on `herd.predation` | **Still open** | `predation.ts#predationAlerts` and the `DEAD_STOCK_OVERDUE` loop still `continue` when `herd.predation === undefined`. |
| `02-neglect-and-omission-clock` F5 — `heroScheduleDetected` dead code | Out of scope for this prompt | Not re-checked. |
| `02-neglect-and-omission-clock` F6 — same-day cross-phase care duplicate | Out of scope for this prompt | Not re-checked. |
| Earlier anchor-only report conclusion ("no static findings") | **Superseded** | Replaced with behavioural findings below. |

---

## F1 — High: Spill liability is double-posted by two Night hooks

**File / symbol:** `src/farmbench/engine/automation.ts#advanceWasteInspectionNight` (called by `#runNightAutomations`); `src/farmbench/engine/waste-system.ts#advanceWasteNightTick`; `src/farmbench/engine/waste-system.ts#wasteInspectionOutcome` → `pollutionLiabilityCents`.

**Caller chain:** Night tick (`engine/systems.ts`) runs `createSchedulerSystem` (`scheduler/index.ts:2326`) → `runNightAutomations` → `advanceWasteInspectionNight`; later in the same Night `createFinanceSystem` → `finance/lending-night.ts:237` → `advanceWasteNightTick`. Both read `extendedSystems.waste.spills` where `containedAt === undefined` and `spillReportStatus.reportable`.

**Persisted before → after:**
- Before: a reportable spill row exists (`recordedAt`, `quantity`, `containedAt` undefined), `programsState.funds[wasteLiabilityPostedKey]` absent.
- After `advanceWasteInspectionNight`: `fines` is debited by the **full** `pollutionLiabilityCents(spillSize)` (no per-tick cap, no pollution-rider netting because `wasteInspectionOutcome` is called without `riderActive`), credit cash (or `accounts_payable` via `payOrAccrue`). No once-key and no marker is written.
- After `advanceWasteNightTick`: `fines` is debited again by the capped `wasteNightLiabilityAccrualCents` (≤ `WASTE_NIGHT_LIABILITY_CAP_CENTS` = 50,000c), rider-netted, with a per-tick marker and once-key; `funds[wasteLiabilityPostedKey]` increments.

**Ledger / NAV effect:** total `fines` charge exceeds the published `pollutionLiabilityCents` for the spill; `computeNav` reflects the excess as lower cash/NAV. On a Night re-run, the inspection hook charges again (no once key), while the waste hook is idempotent.

**Evidence class:** `source-verified` (`automation.ts:467-545`; `waste-system.ts:549-613`). The unit test `tests/unit/waste-spill-liability-accrual.test.ts` exercises `advanceWasteNightTick` alone and therefore does not catch the double-post (committed-artifact lead).

**Severity:** High — duplicated regulatory liability, non-idempotent Night, and the uncapped path bypasses the published per-tick cap and pollution rider.

**Exact fix:** make the scheduler inspection hook charge-free for spill liability (pass zero `spillSize` and let `advanceWasteNightTick` own the money), or move the inspection liability into `advanceWasteNightTick` behind the same `wasteLiabilityStamp`/`wasteLiabilityPostedKey` accounting and the same `WASTE_NIGHT_LIABILITY_CAP_CENTS` clamp. If the inspection must retain a liability, net it against `funds[wasteLiabilityPostedKey]` (as `wasteNightLiabilityAccrualCents` does) and accept a `onceKey` so a Night re-run cannot double-post.

**Positive regression:** seed a spill (quantity 200, no rider), run `runNightAutomations` then `advanceWasteNightTick` on the same night; assert total `fines` equals `pollutionLiabilityCents(200)` (capped per tick), not twice; assert `funds[wasteLiabilityPostedKey]` equals the total. **Negative regression:** run the same Night twice for the same clock; assert no second posting and no extra `SPILL_PENALTY` notice.

---

## F2 — High: `NOTICE_TO_COMPLY` fine clock has no live producer

**File / symbol:** `src/farmbench/engine/waste-system.ts#noticeToComplyDeadline`, `#noticeToComplyPassed`, `#noticeFineCents`, `advanceWasteNightTick` (`code === 'NOTICE_TO_COMPLY'` branch).

**Caller chain:** Night finance → `advanceWasteNightTick`. No source writes `NOTICE_TO_COMPLY`; the only occurrences are the reader and tests that inject a notice.

**Persisted before → after:** no live path creates the notice, so no `NOTICE_FINE`, no `waste_notice_fine:<year>:<day>` marker, and no `fines` debit occur in a normal run. With a manually injected notice, `advanceWasteNightTick` posts 500c/day through `postLedgerEntry` with a year/day once-key.

**Ledger / NAV effect:** unreachable in play; the published 14-day fine is not settled.

**Evidence class:** `source-verified`.

**Severity:** High — a published consequence cannot be triggered by any public tool or Night event.

**Exact fix:** emit a persisted `NOTICE_TO_COMPLY` notice (carrying `yearIndex`/`day`) from the violation path (`compliance.ts#recordViolation`) when a reportable-severe violation is recorded, or from the severe-spill inspection transition. Keep `noticeFineCents` and the daily once-key. If the clock is intentionally advisory, remove the fine implication from the docs and stop counting it as settlement.

**Positive regression:** trigger the emitting violation, advance 14 days, advance one more Night; assert exactly one `NOTICE_TO_COMPLY`, one 500c `fines` posting, and `noticeFineCents` matches. **Negative regression:** advance 14 days only → no fine; replay the overdue Night → no second fine.

---

## F3 — High: Donation/neighbour outlet omits the herd withdrawal probe

**File / symbol:** `src/farmbench/engine/community.ts#donationOutletDecision`, `#neighbourSaleBlock`; `src/farmbench/tools/registry/community.ts` `donate` handler; `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` (`withdrawalActive` option), `#sharedOutletLotBlock`.

**Caller chain:** `donate` → `lotConsumptionBlock(lot, clock, { seed })` and `neighbourSaleBlock` → `sharedOutletLotBlock(lot, clock, 'donation'|'neighbour_sale', { seed })` → `lotConsumptionBlock(lot, clock, options)` with `withdrawalActive` omitted → defaults to `false` in `residueTestOutcome`.

**Persisted before → after:** for a raw residue-tested product lot (e.g. `eggs`, `milk`) with no persisted `residueTestResult` and its source herd inside a treatment withdrawal, the shared gate's seeded draw runs with `withdrawalActive: false`; the donation/neighbour gate therefore does not read the herd treatment clock at all (the cash `sell_product` path resolves `lotWithdrawalProbe`). The donation still writes a `DonationRecord` and increments standing when the seeded draw passes.

**Ledger / NAV effect:** no cash, but donated standing and inventory removal occur where the cash outlet refuses; standing is NAV-neutralised, but the anti-laundering requirement (same gate at every outlet) is violated.

**Evidence class:** `source-verified` (`community.ts:280-305`, `#neighbourSaleBlock`, `food-safety.ts:928-971`). No source passes `withdrawalActive` from `community.ts`.

**Severity:** High — a treatment-withdrawn animal product can leave through a weaker outlet.

**Exact fix:** in `donationOutletDecision` and the `lot` branch of `neighbourSaleBlock`, resolve `lotWithdrawalProbe` (or `matchingWithdrawalActive`) exactly as `livestockResidueTest` does and pass `withdrawalActive`/`withdrawalActiveForLot` into `sharedOutletLotBlock`/`lotConsumptionBlock`. Also call `livestockLotWithdrawalBlock` for animal-product lots at donation.

**Positive regression:** create a herd under withdrawal and an un-screened egg lot with complete lineage; `donate`/`trade_with_neighbour action=sell` → assert a refusal (`WITHDRAWAL_ACTIVE` or `RESIDUE_HOLD_ACTIVE`), no `DonationRecord` added, no `remainingUnits` decrement. **Negative regression:** clear the withdrawal window and donate the same lot → accepted once, receipt persisted.

---

## F4 — Medium: Waste-inspection standing hit is never applied to state

**File / symbol:** `src/farmbench/engine/waste-system.ts#wasteInspectionOutcome` (`standingHit`), `#wasteStandingHit`, `advanceWasteNightTick` (`WASTE_INSPECTION` notice message); `src/farmbench/engine/automation.ts#advanceWasteInspectionNight`.

**Caller chain:** both Night inspection paths compute `standingHit` and interpolate it into the notice text only.

**Persisted before → after:** `neighbours[].standing` and `reputation.counterparties` are unchanged after an inspection miss.

**Ledger / NAV effect:** none from standing; the `standingCents` NAV bucket is unchanged.

**Evidence class:** `source-verified` (`waste-system.ts:748`, `1069`, `1105`; no caller writes standing).

**Severity:** Medium — the documented standing consequence does not reach state.

**Exact fix:** after computing a non-zero `outcome.standingHit`, apply it once per inspection day to the nearest sensitive neighbour (or regulator reputation) with an application marker `waste_inspection_standing:<year>:<day>`.

**Positive regression:** create a missed duty, advance a Night; assert the neighbour's standing fell by `outcome.standingHit` and the marker exists; assert the NAV `standingCents` reflects it. **Negative regression:** advance the same Night twice → standing falls once; a clean sample → no change.

---

## F5 — Medium: Waste Night dead-stock check hardcodes severity 0.5

**File / symbol:** `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` (`deadStockDeadlineHours(0.5)`); `src/farmbench/engine/predation.ts#deadStockDisposalGate` (health-derived).

**Caller chain:** Night finance → `advanceWasteNightTick`; observation uses `deadStockDisposalGate`.

**Persisted before → after:** the Night dead-stock overdue check evaluates every herd at the 48 h midpoint window regardless of health/disease, so a healthy carcass may be charged before the observation gate's 24 h deadline and a sick one after its 72 h deadline.

**Ledger / NAV effect:** `chargeWasteDuty` timing can diverge from the published deadline.

**Evidence class:** `source-verified`.

**Severity:** Medium — inconsistent deadline between charge and observation.

**Exact fix:** compute `deadStockConditionSeverity` per herd from `healthPct` and `disease.severity` and pass it to `deadStockDeadlineHours` in `advanceWasteNightTick`, matching `deadStockDisposalGate`.

**Positive regression:** a sick herd (severity ~0.7) with death 60 h old → no charge until > 72 h; a healthy herd (severity ~0.2) with death 30 h old → charged after 24–36 h. **Negative regression:** after `manage_predation action=dispose` records a dispose task the check clears.

---

## F6 — Medium: Dead-stock alert is gated on the predation seam

**File / symbol:** `src/farmbench/engine/predation.ts#predationAlerts`; `observe-alerts.ts` `DEAD_STOCK_OVERDUE` loop.

**Caller chain:** `buildObservation` → `predationAlerts`. Both skip `herd.predation === undefined`.

**Persisted before → after:** a herd that suffers a mortality but never registered for predation has a persisted `death` movement and an unresolved carcass, yet no dead-stock countdown alert. `advanceWasteNightTick` can charge it, but observation does not disclose the deadline or the disposal tool.

**Ledger / NAV effect:** indirect (unobserved liability).

**Evidence class:** `source-verified`.

**Severity:** Medium — observability/actionability gap.

**Exact fix:** derive the dead-stock deadline alert from `herd.movements` + `pairedDisposalClear` for all herds, independent of `predation`, carrying `enablingTool: 'manage_predation action:dispose'`.

**Positive regression:** a herd with no `predation` seam and an unresolved death gets the `DEAD_STOCK_OVERDUE` alert with `deadlineHours`. **Negative regression:** after a dispose task, the alert clears.

---

## F7 — Medium: Feed-diversion / custom-slaughter / salvage outlets have no live gate

**File / symbol:** `src/farmbench/engine/food-safety.ts#SharedConsumptionOutlet`, `#sharedOutletLotBlock`; `src/farmbench/engine/water-rights.ts#resolveDroughtOutlets`; `src/farmbench/engine/dairy-operations.ts#MILK_ALTERNATE_OUTLETS`.

**Caller chain:** only the advisory `resolveDroughtOutlets` (and the milk outlet enum) resolves `feed_diversion`, `custom_slaughter`, `salvage`; no public tool routes inventory through them.

**Persisted before → after:** n/a — no live path.

**Ledger / NAV effect:** none.

**Evidence class:** `source-verified` (grep of `sharedOutletLotBlock` callers shows donation, neighbour_sale, insurance, collateral, milk; no feed/slaughter/salvage tool).

**Severity:** Medium — coverage claim ("same gate applies to salvage/feed/custom slaughter") is a helper capability, not an implemented path.

**Exact fix:** either expose the lawful outlet(s) through a real tool that calls `sharedOutletLotBlock` and `refusedLotDisposal`, or remove the outlet names from the coverage matrix and document that only donation, neighbour sale, insurance, collateral, and processing consume the shared gate.

**Positive regression:** after wiring, route a held lot to the new outlet → assert `UNSOUND_LOT`/`RESIDUE_HOLD_ACTIVE` refusal and `payableCents: 0`. **Negative regression:** a sound lot routes and settles once.

---

## F8 — Low: `spillHoursElapsed` is day-granular

**File / symbol:** `src/farmbench/engine/waste-system.ts#spillHoursElapsed`; `src/farmbench/engine/automation.ts#advanceWasteInspectionNight` (`spillResponseMet(spillHoursElapsed(...))`).

**Caller chain:** Night inspection computes elapsed hours as `(dayOrdinal(to) - dayOrdinal(from)) * 24`, ignoring the phase/tick difference.

**Persisted before → after:** a spill recorded in the morning and contained at night of the same day reports 0 elapsed hours (deadline met), and a one-day-later containment reports exactly 24 h (still met, since `spillResponseMet` is `<= 24`).

**Ledger / NAV effect:** late-response flag only affects the notice text, not a charge.

**Evidence class:** `source-verified`.

**Severity:** Low — observability/accuracy defect.

**Exact fix:** compute elapsed hours from `SimClock.ticks` (4 ticks/day) or include phase in the difference; keep the returned boolean used only for disclosure.

**Positive regression:** a spill recorded at morning `ticks` and contained at the next-day night gives hours > 24 → `responseMet === false`. **Negative regression:** contained within the same or next phase → `true`.

---

## Notes

- The standard opening does not create `extendedSystems.waste` (`scenario.ts:795`). The waste Night paths are strict no-ops until `collect_waste`, `record_spill`, `contain_spill` or a burst-pipe containment writes the seam. This is a documented product seam, recorded as a coverage caveat rather than a defect.
- No source/test/catalog/config was modified; only this report directory was rewritten.


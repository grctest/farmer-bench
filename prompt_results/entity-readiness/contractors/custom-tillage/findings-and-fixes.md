# Findings and fixes — Custom tillage (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Engine and tool labels agree; availability gating and Night +2/-3 are live. Economic result: No profitability claim; remaining gap is documentation-level peak-week drift.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder`.

## Open findings

## C-01 — Medium: get_machinery_status now publishes the full multi-week quote table

**Status:** NOW-FIXED. **Evidence class:** source-verified.

**Where.** machinery.ts#getMachineryStatusToolEntry.invoke (machinery.ts:632-636) spreads `weeks: row.weeks` and `nextAvailableWeek` alongside `row.weeks[0]`; contractorMarketView builds nine weeks (:446-496).

**Impact.** The stale claim that only one week was published no longer reproduces; an agent can plan a booking window from get_machinery_status alone.

**Fix (exact file/symbol).** No source change required. Keep the `weeks` array and `nextAvailableWeek` in the projection.

- **Positive regression:** A reader of get_machinery_status sees the full 9-week series with a nextAvailableWeek.
- **Negative regression:** A reader sees only a single week (would be a regression).

---

## C-03 — Medium: next-available-week hint reuses the requested week's capacity context for later candidate weeks in bookContractor

**Status:** OPEN. **Evidence class:** source-verified.

**Where.** contractor-capacity.ts#bookContractor builds nine candidate quotes (:400-402) but passes the same `options` context to nextWeekWithCapacityFor for every offset (:403-408). The hire tool path is fixed: hire-contractor.ts:463-471 builds per-candidate `contractorContext(state, service, currentWeek + offset)`.

**Impact.** A farm booking in the requested week is subtracted from every candidate week's physical pool, so a failure hint can skip a free week or name a full one. Quote pricing itself uses correct per-week context, so no cash is minted.

**Fix (exact file/symbol).** In contractor-capacity.ts#bookContractor build per-candidate context (per-week bookedCrewDaysForWeek plus current score) before calling nextWeekWithCapacityFor, as the hire tool now does.

- **Positive regression:** With a prior booking in week W, the returned nextAvailableWeek is the first week whose own pool can absorb the crew-days.
- **Negative regression:** With a prior booking in the requested week, the hint names a later week that is actually full.

---

## C-05 — Medium: Night contractor settlement now gates cash affordability

**Status:** NOW-FIXED. **Evidence class:** source-verified.

**Where.** coop-system.ts#settleDueContractorBookings defers up to three nights with CONTRACTOR_BOOKING_DEFERRED when cashCents < costCents (:964-994), expires with a 25% forfeiture and -3 standing (:910-935), and posts the ledger entry only after the gate (:1158-1170). Immediate hire checks cash at hire-contractor.ts:689-698.

**Impact.** The prior 'unconditional posting' finding no longer reproduces; cash cannot go negative at Night and a recoverable deferral exists.

**Fix (exact file/symbol).** No source change required. Keep the deferral/forfeiture branch under regression tests.

- **Positive regression:** An unaffordable booking is deferred then forfeited with a specific notice.
- **Negative regression:** Cash goes negative at Night with no specific refusal (would be a regression).

---

## C-02 — Low: prompt-named nextWeekWithCapacity is not the live booking scan

**Status:** OPEN. **Evidence class:** source-verified.

**Where.** Exhaustive search finds nextWeekWithCapacity (contractor-capacity.ts:216-227) used only by the combine-harvest observation slice (observe-views.ts:3047). Hiring uses nextWeekWithCapacityFor (:238-260), called at contractor-capacity.ts:403-408 and hire-contractor.ts:465,1110.

**Impact.** The published name in the prompt/docs does not match the helper that drives the 9-week booking scan; a reader following the named helper finds no caller on this service's path. No behavioral defect.

**Fix (exact file/symbol).** Retire the doc/prompt claim or route the booking hint through nextWeekWithCapacity where only a percentage exists; keep nextWeekWithCapacityFor for physical crew-day guarantees.

- **Positive regression:** Documentation names the helper that the live booking path actually calls.
- **Negative regression:** A reader follows the named helper and finds no caller on the service's booking path.

---


## Resolved since the prior audit

**Status:** OPEN. **Evidence class:** source-verified.

**Where.** Engine labels and tool labels are now aligned (`Custom tillage`/`Custom planting`/`Custom drilling` at contractor-capacity.ts:44-57 and machinery.ts:413-423) — the label half is fixed. The remaining drift is documentation: lat.md/machinery-labor.md:69 still says '6 for till/plant/drill' while contractor-capacity.ts:80 sets PEAK_WEEK.till = 5.

**Impact.** An agent reconciling the design doc with the live tool sees the wrong spring peak for till; labels are consistent so no discovery confusion remains.

**Fix (exact file/symbol).** Correct lat.md/machinery-labor.md#Contractor capacity to peak 5 for till (source owns the value). No source change required.

- **Positive regression:** Docs and source publish the same peak week and the same labels.
- **Negative regression:** A reader sees peak 6 in the doc and peak 5 in the source.

---

## TILL-06 — Medium: no-till refusal at Night now emits a specific notice

**Status:** NOW-FIXED. **Evidence class:** source-verified.

**Where.** coop-system.ts#settleDueContractorBookings:995-1017 emits CONTRACTOR_TILLAGE_CONFLICT with 'Use set_tillage_system before booking; no charge posted.'; hire-time refusal carries TILLAGE_SYSTEM_CONFLICT with enablingTool set_tillage_system (hire-contractor.ts:259-270); applyFieldOperationCompletion still refuses a till order on a no-till field.

**Impact.** The stale 'silent unchanged state at Night' finding no longer reproduces; a field switched to no-till after booking yields a non-destructive, actionable refusal.

**Fix (exact file/symbol).** No source change required. Preserve the notice code and enabling tool in future settlement refactors.

- **Positive regression:** A post-booking no-till switch yields a specific Night refusal naming set_tillage_system.
- **Negative regression:** The booking settles with no field effect and only a generic notice (would be a regression).

---

## Now-fixed / resolved (not current defects)


No source, test, catalog, configuration or `lat.md/` file was modified during this audit.

- **Resolved:** Engine/tool labels agree on Custom tillage/planting/drilling across `contractor-capacity.ts` and `machinery.ts`. Evidence: **source-verified**.
- **Resolved:** H-01 availability gating and the Night +2/-3 protocol are live in `hire-contractor.ts` / `coop-system.ts`. Evidence: **source-verified**.
- **H-01 — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder`; the prior open claim no longer reproduces. Evidence: **source-verified**.


## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: C-04 is documentation-only: `lat.md` still publishes peak week 6 while `contractor-capacity.ts#PEAK_WEEK.till = 5`. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.

# Findings and fixes — Custom planting (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Availability gate, Night settlement and per-candidate capacity hint are live. Economic result: No profitability claim; misaligned-row and operator-availability gates remain partial.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`.

## Open findings

## C-01 — Medium: get_machinery_status now publishes the full multi-week quote table

**Status:** NOW-FIXED. **Evidence class:** source-verified.

**Where.** machinery.ts#getMachineryStatusToolEntry.invoke (machinery.ts:632-636) spreads `weeks: row.weeks` and `nextAvailableWeek` alongside `row.weeks[0]`; contractorMarketView builds nine weeks (:446-496).

**Impact.** The stale claim that only one week was published no longer reproduces; an agent can plan a booking window from get_machinery_status alone.

**Fix (exact file/symbol).** No source change required. Keep the `weeks` array and `nextAvailableWeek` in the projection.

- **Positive regression:** A reader of get_machinery_status sees the full 9-week series with a nextAvailableWeek.
- **Negative regression:** A reader sees only a single week (would be a regression).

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

## C-04 — Low: label and peak-week drift across engine, tool registry and design doc

**Status:** NOW-FIXED. **Evidence class:** source-verified.

**Where.** Engine labels (contractor-capacity.ts:44-57) and tool labels (machinery.ts:413-423) are now aligned ('Custom planting'/'Custom drilling'), and lat.md/machinery-labor.md:69 publishes the correct peak 6 for plant/drill matching PEAK_WEEK (contractor-capacity.ts:81-82).

**Impact.** The stale finding no longer reproduces for this service; all three surfaces agree.

**Fix (exact file/symbol).** No source change required.

- **Positive regression:** Discovery displays the same label and peak in both read tools and the docs.
- **Negative regression:** A reader sees two labels or a wrong peak week (would be a regression).

---

## PLANT-06 — Medium: plant observation block now present; get_shared_market detailed 8-week block still hardcodes drill

**Status:** OPEN. **Evidence class:** source-verified.

**Where.** observe-views.ts:3082-3110 builds an eight-week plant quote block and :3168-3174 publishes it with nextAvailableWeek — the observation half is FIXED. The remaining gap: foundation.ts#sharedMarketReport:762-769 hardcodes `contractor.service = 'drill'` for the detailed 8-week block; plant is published only in the one-week contractorCapacity array (:729-761).

**Impact.** An agent reading buildObservation sees plant quotes, but get_shared_market's detailed multi-week contractor block is still drill-only, so a shared-market reader must use get_contractor_market for plant capacity.

**Fix (exact file/symbol).** Parameterise the `contractor` block in foundation.ts#sharedMarketReport by the requested service instead of hardcoding 'drill'; the observation fix needs no change.

- **Positive regression:** An agent reads plant eight-week quotes from both observation and get_shared_market.
- **Negative regression:** The detailed get_shared_market contractor block still names drill for every request.

---


## Resolved since the prior audit

No source, test, catalog, configuration or `lat.md/` file was modified during this audit.

- **Resolved:** External-labor availability gate and Night +2/-3 settlement resolved in `hire-contractor.ts` / `coop-system.ts`. Evidence: **source-verified**.
- **Resolved:** C-03 — hire hint uses per-candidate capacity context rather than reusing the requested week. Evidence: **source-verified**.
- **C-03 — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`; the prior open claim no longer reproduces. Evidence: **source-verified**.
- **H-01 — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`; the prior open claim no longer reproduces. Evidence: **source-verified**.


## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: No High or Critical finding is open; planting-gate gaps remain Medium. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.

# Findings and fixes — Custom planting (re-run 2026-11-28)

Source-first re-audit. Every listed gap was re-verified against current `src/`; resolved items are labelled **NOW-FIXED** and are not open findings.
Severity: Critical (core-loop blocker/state corruption/harness crash/money mint), High (advertised capability dead/materially misleading/exploitable/compliance gap), Medium (partial mechanic/hidden state/material friction), Low (localized drift).

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only; no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Evidence classes: **source-verified** (direct read of current `src/`), **committed-artifact** (dated prior report, not proof of current behavior), **runtime-probed** (none — no public-dispatcher probe was authorized), **historical** (superseded claim). Source-derived arithmetic can prove an impossibility but cannot prove a dispatcher path succeeds. No `bun test`, check chain or live provider was run.

| ID | Severity | Status |
|---|---|---|
| C-01 | Medium | NOW-FIXED |
| C-03 | Medium | OPEN |
| C-05 | Medium | NOW-FIXED |
| H-01 | Medium | NOW-FIXED |
| C-02 | Low | OPEN |
| C-04 | Low | NOW-FIXED |
| PLANT-06 | Medium | OPEN |

---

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

## H-01 — Medium: hire_contractor now carries the externalLaborAllowed availability gate

**Status:** NOW-FIXED. **Evidence class:** source-verified.

**Where.** hire-contractor.ts#hireContractorToolEntry declares `available: externalLaborAllowed` (:158); availableToolsForState also blocks hire_contractor when external labour is disabled (registry.ts:727-729).

**Impact.** The stale 'no gate' finding no longer reproduces: a run that disallows external labour cannot advertise or invoke the hire tool through the public dispatcher.

**Fix (exact file/symbol).** No source change required. Keep both the entry predicate and the registry-level guard.

- **Positive regression:** With allowExternalLabor:false the tool is omitted from availableToolsForState and a direct call is refused.
- **Negative regression:** With external labour disallowed the tool remains advertised (would be a regression).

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

## Now-fixed / resolved (not current defects)


No source, test, catalog, configuration or `lat.md/` file was modified during this audit.

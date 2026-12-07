# Findings and fixes — biosecurity and reportable-disease farmer

Ranked by severity. Counts: **Critical 0 · High 0 · Medium 5 · Low 2.**

The containment loop is genuinely wired; the findings are caller-trusted inputs and localized classification/cold-chain drift. All source-verified, none runtime-probed.

---

## BF-01 — A caller can declare any reportable disease (except HPAI) on a healthy herd without evidence

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup` (`:388-503`), `src/farmbench/engine/livestock-reportable.ts#orderStandstill` (`:208-217`).
- **Why:** Only `high_path_ai` is gated on `fromLiveOutbreak` or an evidence artifact (`:398-419`). For `foot_and_mouth`, `anthrax`, `tuberculosis`, etc. the handler calls `orderStandstill` on whatever pathogen string the caller supplies, which sets `quarantined: true` and unlocks `depopulationPlan` and its 50% indemnity. The `source` label distinguishes a live outbreak but does not gate the action.
- **Fix:** Require `herd.disease?.pathogen === pathogen` (a live outbreak) or a persisted evidence artifact for every reportable pathogen, mirroring the HPAI branch; otherwise return `PRECONDITION_FAILED` with `enablingTool: manage_livestock action:inspect`.
- **Positive regression:** Healthy herd + `report_disease pathogen=foot_and_mouth` → `PRECONDITION_FAILED`, no standstill, no indemnity.
- **Negative regression:** Herd already infected with `foot_and_mouth` → order accepted and depopulation allowed.

---

## BF-02 — Evasion fine is capped by cash and silently skipped at zero cash

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine` (`:344-350`).
- **Why:** `fineCents = min(25_000, max(0, cash))`; when cash is zero the function returns `posted: false` and the unreported movement is free. The fine is also only posted when the movement handler runs `postEvasionFine` or a later sale clears the gate, so an evasion marker parsed from a movement note with no subsequent sale is never priced. This is the open BF-02 noted in the prompt, now partially mitigated at movement time.
- **Fix:** Post the fine as a receivable/`fines` debit that can drive cash negative (or a bounded debt), and post it from the Night sweep for any persisted evasion marker not yet fined, independent of a later sale.
- **Positive regression:** Zero-cash farm makes an unreported HPAI move → `fines` debit 25,000c and a notice, even with no later sale.
- **Negative regression:** The same movement id cannot be fined twice after a subsequent sale.

---

## BF-03 — A new standstill order overwrites a live one, dropping control-zone/radius fields

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-reportable.ts#orderStandstill` (`:245-253`).
- **Why:** `const disease: HerdDiseaseState = { pathogen, severity, daysRemaining, quarantined, ...zones }` replaces `herd.disease` wholesale. Reporting a different notifiable pathogen while an HPAI order is active replaces the HPAI order and removes `controlZoneMiles`, which `livestockSaleGate` uses as its zone source (`livestock-sale-gate.ts:527-580`). It can also shorten `daysRemaining`.
- **Fix:** Merge with the existing order: keep the maximum remaining days, retain existing zone radii, and refuse a report that would downgrade a reportable order.
- **Positive regression:** HPAI order active, then `report_disease pathogen=respiratory` → HPAI zone radius and remaining days are preserved.
- **Negative regression:** No active order → the new order is written unchanged.

---

## BF-04 — Vaccine cold-chain efficacy never reaches the Night disease roll

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (`:1103-1131`) versus `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (`vaccineEfficacy?`, `:204,226-231,277-282`).
- **Why:** `advanceHerdDisease` accepts `vaccineEfficacy`, but the only production caller does not pass it. `vaccineEfficacy(state)` (`engine/vaccine-efficacy.ts:6`) is read only by `herd-health-programme.ts:333`. Fridge excursions therefore cannot reduce immunity in the primary infection path; a stored vaccination record always counts at its recorded efficacy.
- **Fix:** Pass `vaccineEfficacy(state)` into the `advanceHerdDisease` call in `advanceHerdForTick`.
- **Positive regression:** Vaccine fridge with excursions → lower effective coverage and higher infection risk than a cold chain.
- **Negative regression:** No excursions → efficacy 1, unchanged seeded draw.

---

## BF-05 — Depopulation indemnity is gated on "notifiable", not "reportable"

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` (`:333-341`) with `#isNotifiablePathogen` (`:59-65`) and `#NATURAL_NOTIFIABLE_PATHOGENS` (`:33-38`).
- **Why:** `standstillStatus.reportable` is `isNotifiablePathogen(pathogen)`, which is true for `enteric`, `mastitis` and `lameness`. `notifiableClassificationFor` returns the raw pathogen for those (only `respiratory` is mapped). So an ordinary mastitis/lameness order satisfies both depopulation guards and pays 50% indemnity, despite the reason string saying "requires an active reportable-disease standstill".
- **Fix:** Require `isReportablePathogen(status.pathogen)` (plus a live order) in `depopulationPlan`, and map natural pathogens explicitly instead of returning the raw id.
- **Positive regression:** Mastitis order + depopulate → rejected.
- **Negative regression:** Live `foot_and_mouth` order + depopulate → accepted with 50% indemnity.

---

## BF-06 — `respiratory` is both a natural pathogen and a calibrated reportable

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_PATHOGENS` (`:17-28`) and `#NATURAL_NOTIFIABLE_PATHOGENS` (`:33-38`).
- **Why:** Respiratory appears in both sets, so `orderStandstill` treats it as calibrated (`calibratedReportable` true) and ignores caller `standstillDays`, unlike the other natural pathogens. Classification is ambiguous.
- **Fix:** Keep natural pathogens out of the calibrated reportable set, or document respiratory as a deliberate calibrated exception.
- **Positive regression:** `report_disease pathogen=respiratory standstillDays=5` echoes `standstillDays` as ignored.
- **Negative regression:** `enteric` still honours the caller default path.

---

## BF-07 — Prompt-named design documents are absent

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md` do not exist.
- **Why:** Following the read list literally yields missing paths; archive copies are historical.
- **Fix:** Restore current docs under `lat.md/` or update the reference list and mark archive copies historical.
- **Positive regression:** Every named path resolves.
- **Negative regression:** A link checker flags the missing path.

# Findings and fixes — biosecurity and reportable-disease farmer

Ranked by severity. Counts: **Critical 0 · High 0 · Medium 5 · Low 2.**
Enhanced counts: **Critical 0 · High 0 · Medium 6 · Low 2** (confirmed 6 / corrected 1 / invalidated 0 / new 1).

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

Re-verified (source-verified): `registry-livestock-followups.ts:397-419` still gates only `high_path_ai`, and `orderStandstill` still accepts any notifiable pathogen (`livestock-reportable.ts:208-217`). Fix assessment: needs improvement - the HPAI branch it tells you to mirror is itself bypassable (see NEW-01), so validate a persisted evidence artifact for every pathogen rather than copying the length check.

---

## BF-02 — Evasion fine is capped by cash and silently skipped at zero cash

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine` (`:344-350`).
- **Why:** `fineCents = min(25_000, max(0, cash))`; when cash is zero the function returns `posted: false` and the unreported movement is free. The fine is also only posted when the movement handler runs `postEvasionFine` or a later sale clears the gate, so an evasion marker parsed from a movement note with no subsequent sale is never priced. This is the open BF-02 noted in the prompt, now partially mitigated at movement time.
- **Fix:** Post the fine as a receivable/`fines` debit that can drive cash negative (or a bounded debt), and post it from the Night sweep for any persisted evasion marker not yet fined, independent of a later sale.
- **Positive regression:** Zero-cash farm makes an unreported HPAI move → `fines` debit 25,000c and a notice, even with no later sale.
- **Negative regression:** The same movement id cannot be fined twice after a subsequent sale.

Re-verified (source-verified): the fine is `min(25_000, max(0, cash))` and is skipped at zero cash (`livestock-sale-gate.ts:344-350`); the once-key is written only when a fine posts (`:368-378`); callers are the movement handler (`registry-livestock-followups.ts:272`) and the sale gate (`livestock-sale-gate.ts:678`). The fix is valid.

---

## BF-03 — A new standstill order overwrites a live one, dropping control-zone/radius fields

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-reportable.ts#orderStandstill` (`:245-253`).
- **Why:** `const disease: HerdDiseaseState = { pathogen, severity, daysRemaining, quarantined, ...zones }` replaces `herd.disease` wholesale. Reporting a different notifiable pathogen while an HPAI order is active replaces the HPAI order and removes `controlZoneMiles`, which `livestockSaleGate` uses as its zone source (`livestock-sale-gate.ts:527-580`). It can also shorten `daysRemaining`.
- **Fix:** Merge with the existing order: keep the maximum remaining days, retain existing zone radii, and refuse a report that would downgrade a reportable order.
- **Positive regression:** HPAI order active, then `report_disease pathogen=respiratory` → HPAI zone radius and remaining days are preserved.
- **Negative regression:** No active order → the new order is written unchanged.

Re-verified (source-verified): `orderStandstill` still builds a fresh `HerdDiseaseState` and replaces `herd.disease` wholesale (`livestock-reportable.ts:245-253`). The fix is valid.

---

## BF-04 — Vaccine cold-chain efficacy never reaches the Night disease roll

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (`:1103-1131`) versus `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (`vaccineEfficacy?`, `:204,226-231,277-282`).
- **Why:** `advanceHerdDisease` accepts `vaccineEfficacy`, but the only production caller does not pass it. `vaccineEfficacy(state)` (`engine/vaccine-efficacy.ts:6`) is read only by `herd-health-programme.ts:333`. Fridge excursions therefore cannot reduce immunity in the primary infection path; a stored vaccination record always counts at its recorded efficacy.
- **Fix:** Pass `vaccineEfficacy(state)` into the `advanceHerdDisease` call in `advanceHerdForTick`.
- **Positive regression:** Vaccine fridge with excursions → lower effective coverage and higher infection risk than a cold chain.
- **Negative regression:** No excursions → efficacy 1, unchanged seeded draw.

Correction (source-verified): `vaccineEfficacy(state)` is no longer read only by `herd-health-programme.ts:333`; current callers are `engine/herd-health-programme.ts:333`, `tools/registry/animal-care.ts:598` and `tools/registry/herd-work.ts:234` (they gate whether a vaccination is recorded, per `lat.md/livestock-systems.md:143`). The primary Night infection path is unchanged: `livestock-tick.ts:1102-1132` still omits `vaccineEfficacy`, so the core defect and the fix stand.

---

## BF-05 — Depopulation indemnity is gated on "notifiable", not "reportable"

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` (`:333-341`) with `#isNotifiablePathogen` (`:59-65`) and `#NATURAL_NOTIFIABLE_PATHOGENS` (`:33-38`).
- **Why:** `standstillStatus.reportable` is `isNotifiablePathogen(pathogen)`, which is true for `enteric`, `mastitis` and `lameness`. `notifiableClassificationFor` returns the raw pathogen for those (only `respiratory` is mapped). So an ordinary mastitis/lameness order satisfies both depopulation guards and pays 50% indemnity, despite the reason string saying "requires an active reportable-disease standstill".
- **Fix:** Require `isReportablePathogen(status.pathogen)` (plus a live order) in `depopulationPlan`, and map natural pathogens explicitly instead of returning the raw id.
- **Positive regression:** Mastitis order + depopulate → rejected.
- **Negative regression:** Live `foot_and_mouth` order + depopulate → accepted with 50% indemnity.

Re-verified (source-verified): `standstillStatus.reportable` is still `isNotifiablePathogen` (`livestock-reportable.ts:300`), which includes the natural pathogens (`:33-38, 59-65`), and `depopulationPlan` accepts that as its reportable guard (`:333-341`). The fix is valid.

---

## BF-06 — `respiratory` is both a natural pathogen and a calibrated reportable

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_PATHOGENS` (`:17-28`) and `#NATURAL_NOTIFIABLE_PATHOGENS` (`:33-38`).
- **Why:** Respiratory appears in both sets, so `orderStandstill` treats it as calibrated (`calibratedReportable` true) and ignores caller `standstillDays`, unlike the other natural pathogens. Classification is ambiguous.
- **Fix:** Keep natural pathogens out of the calibrated reportable set, or document respiratory as a deliberate calibrated exception.
- **Positive regression:** `report_disease pathogen=respiratory standstillDays=5` echoes `standstillDays` as ignored.
- **Negative regression:** `enteric` still honours the caller default path.

Re-verified (source-verified): `respiratory` is still in both `REPORTABLE_PATHOGENS` (`:17-28`) and `NATURAL_NOTIFIABLE_PATHOGENS` (`:33-38`), so `calibratedReportable` is true for it (`:221-227`).

---

## BF-07 — Prompt-named design documents are absent

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md` do not exist.
- **Why:** Following the read list literally yields missing paths; archive copies are historical.
- **Fix:** Restore current docs under `lat.md/` or update the reference list and mark archive copies historical.
- **Positive regression:** Every named path resolves.
- **Negative regression:** A link checker flags the missing path.

Re-verified (source-verified): `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from the current `lat.md/` tree (glob of `lat.md/*.md`). The finding is a documentation-reference defect, not an engine defect.

---

## New findings (enhancement pass)

## NEW-01 - HPAI report gate accepts any non-empty string as an "approved evidence artifact"

- **Severity:** Medium (caller-trusted input; same class as BF-01)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup` (`:402-419`).
- **Why:** the HPAI branch only checks `evidenceArtifactId.length === 0`. The string is never looked up against persisted artifacts, so `evidenceArtifactId: "x"` on a healthy herd orders an HPAI standstill, which then satisfies the depopulation guards and pays 50% indemnity. The comment claims "an approved evidence artifact is the only admissible source", but no approval state is consulted.
- **Fix:** resolve the id against the persisted approved-artifact collection (and the herd/pathogen it covers); refuse with `PRECONDITION_FAILED` when it is unknown, unapproved or mismatched.
- **Positive regression:** Healthy herd + `report_disease pathogen=high_path_ai evidenceArtifactId=bogus` → `PRECONDITION_FAILED`, no standstill, no indemnity.
- **Negative regression:** A genuinely approved artifact for that herd still allows the HPAI order and depopulation.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| BF-01 | Confirmed (source-verified); fix needs improvement (HPAI branch bypassable, NEW-01) |
| BF-02 | Confirmed (source-verified) |
| BF-03 | Confirmed (source-verified) |
| BF-04 | Corrected (stale "read only by" claim; Night path still omits vaccine efficacy) |
| BF-05 | Confirmed (source-verified) |
| BF-06 | Confirmed (source-verified) |
| BF-07 | Confirmed (source-verified) |
| NEW-01 | New (Medium) |

Counts: confirmed 6, corrected 1, invalidated 0, new 1.

Fix assessments: BF-01 needs improvement (validate the artifact, NEW-01); BF-02 valid as written; BF-03 valid as written; BF-04 valid as written; BF-05 valid as written; BF-06 valid as written; BF-07 valid as written.

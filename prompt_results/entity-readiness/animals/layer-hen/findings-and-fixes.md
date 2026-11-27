# Findings and fixes — laying hen

Severity: Critical/High/Medium/Low per prompt. Every finding has an exact file/symbol fix plus positive and negative regression scenarios.

---

## F1 — HIGH — HPAI is not a naturally occurring poultry event
**Finding.** The defining catastrophe is operator-ordered only: `livestock-reportable.ts:134-137` states no natural poultry HPAI draw is introduced in `livestock-disease.ts` to preserve seeded baselines; the 6.2-mile zone (`calibrated-livestock.ts:407`) exists only after `orderStandstill`.
**Evidence.** source-verified chain `report_disease high_path_ai` → `orderStandstill:201-266` → `depopulateFollowup:501-593`.
**Fix.** Add a seeded low-probability HPAI draw behind a ruleset flag, or document the operator-ordered contract in `lat.md/livestock-systems.md`.
**Regressions.** +: order applies zone and one indemnity. −: sale from inside zone blocked.

---

## F2 — MEDIUM — `enterpriseDailyOutput` is advisory, not the egg accrual path
**Finding.** `enterpriseDailyOutput:428-463` computes 0.85 eggs/head/day but is consumed only by `observe-alerts.ts:2160`; actual egg lots come from `manage_livestock action:collect` (`registry-livestock.ts:1203-1206,1588-1590`).
**Fix.** Expose `uncollectedEggs` in `buildObservation` with the enabling collect tool.
**Regressions.** +: collect books dozens with persisted grade. −: no collect → no egg revenue.

---

## F3 — MEDIUM — Prompt/starter drift: catalog declares `starter_head: 60`
**Finding.** Prompt says the 60-hen starter is only a scenario convention; `animals.json` has `starter_head:60` with no confirmed live consumer.
**Fix.** Remove the field or cite it as authority in the prompt/docs; add a live consumer or an assertion that it matches `buyLivestock` defaults.
**Regressions.** +: catalog and handler agree. −: mismatch → catalog lint fails.

---

## F4 — MEDIUM — Layer growth figure drift (1.8 kg vs shipped 2.0 kg)
**Finding.** Prompt says 1.8 kg market weight; `SPECIES_GROWTH_CURVES.layer.marketWeightKg = 2` (`livestock-growth.ts:127`), `weightAtAgeKg('layer',126)=2` (runtime-probed).
**Fix.** Update the prompt to 2.0 kg or change the curve with golden regeneration.
**Regressions.** +: weight@126 = 2.0. −: golden drift detected.

---

## F5 — LOW — `survivorsAfterDays` is a dead re-export
**Finding.** `calibrated-livestock.ts#survivorsAfterDays:105` has no live caller (grep only definition/tests); its mortality arithmetic is advisory as the prompt anticipates.
**Fix.** Give it a live cohort-readout caller or mark it explicitly advisory in docs.
**Regressions.** +: readout lists expected survivors. −: no code path changes state from it.

---

## F6 — LOW — No molt-window forecast in observation
**Finding.** `layerProductionFactor` is live but no observation field names days-to-molt; heat alerts exist.
**Fix.** Add `photoperiodDaysToMolt` to flock observation.
**Regressions.** +: agent sees the window. −: stale field fails invariant.

---

## F7 — LOW — Missing layer-specific routine id for egg collection
**Finding.** `ROUTINE_PROCEDURES`/`CARE_TASK_SPECS` have generic feed/water/bedding tasks; no `egg_collection` routine id, though `collect` persists egg lots.
**Fix.** Add an `egg_collection` procedure or map `collect product=eggs` into the care ledger.
**Regressions.** +: claim-once per tick. −: duplicate claim rejected.

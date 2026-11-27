# Findings and fixes — beef cow-calf

---

## F1 — MEDIUM — No explicit THI→conception penalty symbol
**Finding.** Heat intake is live (`heatIntakeFactor`, tick callers) and breeding condition gates exist (`BREEDING_WINDOWS`), but no dedicated THI-conception/early-embryonic-loss constant or caller was found by name.
**Fix.** Add `thiConceptionPenalty` consumed by `advanceHerdGestation`/`advanceHerdDisease` and exposed in observation.
**Regressions.** +: moderate THI normal conception. −: heatwave lowers conception and intake.

---

## F2 — MEDIUM — Dehorn/castrate/tag not distinct routine ids
**Finding.** `ROUTINE_PROCEDURES`/`CARE_TASK_SPECS` are generic; no confirmed cow-calf-specific routine ids.
**Fix.** Add the three routines and expose due tasks in observation.
**Regressions.** +: routine claim-once per tick. −: duplicate claim rejected.

---

## F3 — MEDIUM — No seeded proof of in-run calving
**Finding.** 283 d gestation fits 365 d by arithmetic, but no dispatcher probe confirmed a cow bred early can calve in the same run.
**Fix.** Add a fixed-seed breed-at-day-1 regression.
**Regressions.** +: calving before day 365. −: breeding below age/BCS rejected.

---

## F4 — LOW — Pasture vs barn manure flows not pinned by a seeded assertion
**Finding.** Both flows exist in nutrient state; no run-level probe confirms distinct quantities across phase boundary.
**Fix.** Add tick assertion for `head × 25` kg/day and barn vs pasture separation.
**Regressions.** +: quantities persist. −: setback violation rejected at application.

---

## F5 — LOW — Dystocia assistance consequences not dispatcher-probed
**Finding.** `parturition(assist)` and vet call exist; no runtime proof that unassisted dystocia threatens cow and calf.
**Fix.** Add seeded dystocia probe with assisted/unassisted arms.
**Regressions.** +: assisted survival. −: unassisted loss recorded and non-destructive code.

---

## F6 — LOW — Calf/cull grades not exposed to the agent
**Finding.** Grading is state-derived in `processorDeliveryAcceptance`, but observation lacks `calfGrade`/`cullQuote`.
**Fix.** Add grade/quote fields to herd observation.
**Regressions.** +: grade quoted from state. −: withdrawal blocks sale.

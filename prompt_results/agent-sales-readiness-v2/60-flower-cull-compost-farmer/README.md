# 60 - The flower-cull-compost farmer

Lens: unmarketable flowers are a grade-routing and disposal boundary, not a cash mint.

## Verdict

**Partially functional -> Partially functional (unchanged after re-verification).**

- Technical support: **partial**. Cull grading is state-derived and blocks donation and ordinary
  sales, and cull disposal is cash-honest. But the dedicated `flower_cull` channel is unreachable
  for its only accepted grade, flower cull cannot feed compost, and there is no flower-cull waste
  duty.
- Economic result: **no mint found**. Cull flowers cannot be laundered into cash or standing; the
  open question is whether they have any economic trace at all beyond a paid disposal.

### Enhancement pass

Counts: **5 confirmed / 1 corrected / 0 invalidated / 2 new** (6 original findings re-derived from
current source; no runtime probe). F60-05 was narrowed: cull counts are published through
`flowerEnterpriseObservation`/`get_flower_enterprise`, only compost feedstock availability is
missing. NEW-01 records that the cull count uses a different grade resolver than settlement;
NEW-02 records two conflicting flower disposal cost authorities. See [[findings-and-fixes.md]] and
[[verification.md]].

## Premise corrections

- The prompt says `GRADE_DISCOUNTS` has no flower-cull grade. It does: `cull: 0.65` plus
  `florist_a/b/c` at `src/farmbench/engine/grade-discounts.ts:58-64`.
- The prompt says no sale tool refuses a cull flower lot. `UNSOUND_LOT_GRADES` includes `cull`
  (`src/farmbench/engine/food-safety.ts:480-489`) and the shared gate refuses it. What is missing is
  a working *salvage* outlet (see F60-01).

## Files

- [[stage-01-orientation.md]]
- [[stage-02-grade-routing.md]]
- [[stage-03-no-cash-for-cull.md]]
- [[stage-04-compost-boundary.md]]
- [[stage-05-waste-duty-gate.md]]
- [[stage-06-donation-boundary.md]]
- [[stage-07-catalog-tool-wiring.md]]
- [[stage-08-settlement-evidence.md]]
- [[findings-and-fixes.md]]
- [[verification.md]]

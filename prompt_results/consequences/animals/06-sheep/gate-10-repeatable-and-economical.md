# Gate 10 — Repeatable and economical

**Verdict: pass with caveats (source-verified).** A second season/flock cycle is structurally reachable and guard paths fail safely; sheep economics are only partly measured.

## Repeatability

- The annual cycle repeats: breeding windows (`livestock-breeding.ts#BREEDING_WINDOWS` ewe
  `240` days / `2.5` condition / `147` gestation), lambing into the same herd, annual
  shearing (`woolLastShearYearIndex` per crop year), and per-year wool lot ids. No harness
  fault (throw, unbounded loop or negative balance) was found on the sheep path by reading.
- Records are bounded: `MAX_CARE_TASK_RECORDS` 20, movement cap 256, copper stamps 16,
  predation events 24, incident history 8, diagnostics 12, genetics ledger 400. A long run
  trims instead of growing without bound.
- Guard paths fail closed: unknown herd → `UNKNOWN_ID`; wrong species → `WRONG_SPECIES`;
  stale guardian → `GUARDIAN_WALK_STALE`; no live guard → `PRECONDITION_FAILED`; immobile
  frozen water → `WATER_FROZEN`; un-rested paddock → `PASTURE_REST_REQUIRED`; second clip → `ALREADY_SHEARED`.
- Terminal state is reachable: a flock can be sold/culled to zero head, wool lots sold, and
  the herd row retired (`registry-livestock-depth.ts` splices an emptied herd).

## Economics (source-derived only, not measured)

- Wool: `8 lb/head/shear` (`WOOL_LB_PER_SHEEP_SHEARING`) × catalog `113c/lb` ×
  `gradeMultiplier(A/B/C)`; one clip per ewe per year. At A, ~`$9.04`/ewe gross; at C the
  grade multiplier cuts it. Shearing labor is `2000c` per care task.
- Lamb/cull: base `20000c`/head in `markets.ts` sheep branch × carcass grade multiplier; the
  auction path uses the herd's live base with the same grade and welfare multipliers.
- Support cost is separate from viability: chores (`hoof_check` 1600c/60d,
  `parasite_check` 1800c/45d), minerals, footbaths, drench, and predator controls
  (35000c fence, dog purchase 40000c) are real cash outflows. No profitability claim is
  made here; wool price is provisional (finding F-04) and no seeded run was executed.

## Multi-year memory

- Copper stamps keep 16 entries, so after 16 doses the oldest dose history is dropped
  (`MAX_COPPER_DOSE_STAMPS`); per-head withdrawal stamps are retired with the animals. This
  is a bounded, documented limit rather than silent amnesia at the year boundary.
- The unshorn-year case is observable through the shear stamp age and the fleece band
  (`fleeceConditionGrade`: ≤120 days A, ≤365 B, older C), so a skipped year degrades the
  next clip instead of silently minting fresh A wool.

Evidence class: source-verified; no runtime probe.

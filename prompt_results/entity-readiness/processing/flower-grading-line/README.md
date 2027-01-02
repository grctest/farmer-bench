# Audit: the flower grading and packing line (FarmBench individual-entity audit)

Prompt: `prompts/plan-prompt/processing-07-flower-grading-line.md`.
Re-derived from current source on 2026-12-29. No fixed-seed dispatcher probe was
executed (no explicit operator authorization was supplied), so every claim below
is `source-verified`, `source-derived arithmetic`, `committed-artifact` or
`historical`; none is `runtime-probed`.

## Verdict (after implementation, 2027-01-02)

**Implemented and verified (targeted regression tests).** Every finding below has been
fixed in the current tree and guarded by source-level regression tests in
`tests/unit/entity-readiness/processing-flower-grading-line.test.ts`:

- The single value-added `flower_grading_line` now exists in `PROCESSING_LINES` with
  grade → cool → pack stages, a 300-bunch/day capacity, a 750,000¢ capital structure and a
  covered per-bunch cost (FG-01).
- The bench refuses `cull` bunches with `UNSOUND_LOT` instead of stamping a 15% premium on
  condemned stock (FG-02).
- The bench premium clears its labour + energy per bunch at the published constants
  (+53.6¢ net per cut_flowers bunch) (FG-03).
- The graded lot has one cooler-scaled shelf-life clock and is excluded from the raw
  vase-life decay pass (FG-04).
- Raw ornamental bunches can no longer reach `florist_direct` through `sell_direct` or
  `settle_florist_demand` until the grading line has minted a `-GRADED` lineage;
  observation surfaces the next enabling tool (FG-05).
- Grading accepts a durable `idempotencyKey`, a `packed` option with per-bunch packaging
  cost and shelf-life bonus, provenance stamps (cut date + stem quality), a persisted
  `gradeFromPersistedQuality` contract, and observation reports a per-grade histogram
  (FG-06..FG-10).

No runtime dispatcher probe was run; all post-implementation evidence is targeted
regression tests and scoped `biome`/`tsc` checks recorded in `verification.md`.

## Original audit verdict (2026-12-29, source-only, historical)

**Partially functional** (source-verified only; runtime not re-probed).

- **Technical support: the loop is only partially assembled.** The published
  `flower_grading` bench (`POSTHARVEST_LINES.flower_grading`), the
  `FLOWER_GRADES` ladder + `persistedFlowerSaleGrade`, the `flower_cooler`
  structure, `hold_flowers`, the nightly vase-life decay and the bouquet
  value-added line all exist and are wired. What does **not** exist is the
  intended single value-added `flower_grading_line` with grade → cool → pack
  stages, a bunch capacity and a per-batch cost (finding **FG-01**, Critical).
  The bench also accepts a `cull` lot and applies its 15% value premium to it
  (**FG-02**, High), the bench's own premium is smaller than its labour+energy
  cost (**FG-03**, High), the graded shelf life is a temperature-blind 7 days
  while the same lot also runs the vase-life clock (**FG-04**, High), and the
  bench gates no downstream florist sale (**FG-05**, High).
- **Economic result: the bench is structurally loss-making at its published
  parameters and adds no sale price uplift.** Per `cut_flowers` bunch:
  labour = 12 min/kg × 30¢/min × 0.36287 kg = 130.6¢; energy = 0.73¢; total
  131.4¢/bunch against a 15% premium of 97.5¢ at the 650¢ catalog base price —
  a **−33.9¢/bunch** NAV loss before any cooler or hauling cost, and
  `sell_direct` prices from the florist grade, not from the graded lot's booked
  value, so the bench earns no extra sale price. Source arithmetic only.

## Configuration recorded for the persona (not executed)

| Item | Recorded value |
|---|---|
| Seed | `farmbench-seed-flower-line-001` (proposed fixed seed; no dispatcher run) |
| Ruleset | `realism_v1` (the only published ruleset) |
| Opening scenario | `reference` / standard tier (`buildStartingState`) |
| Horizon | 365 days = yearIndex 0→1, 1,460 ticks (4 phases/day) |
| Persona | agent running only the flower grading line and its cut-flower inputs, flower cooler, maybe a bouquet line |

## Evidence summary

| Check | Result |
|---|---|
| `PROCESSING_LINES` includes `flower_grading_line` | **No** — absent; `flower_grading_line` has zero occurrences in `src/` |
| `POSTHARVEST_LINES.flower_grading` | present (`postharvest.ts:88`) — 350,000¢, 300 kg/day, 12 min/kg, 2¢/kg, +15%, `florist_a` |
| `FLOWER_GRADES` ladder | present, ordered `florist_a/b/c/cull`; `GRADE_DISCOUNTS` 0 / 0.08 / 0.22 / 0.65 |
| Intake refuses wrong crop / over-capacity | yes — `NON_ORNAMENTAL_LOT` / `CAPACITY_EXCEEDED`; no over-capacity mutation |
| Intake refuses `cull` | **No** — bench accepts a cull bunch and pays it 15% (FG-02) |
| Grade read from persisted state, no caller label | yes — `persistedFlowerSaleGrade`; bench copies persisted grade |
| Cooler as separate seam | yes — `flower_cooler`, `hold_flowers`, `flowerLotCoolingGate` (2-5 °C, 2,400 bunches) |
| Cool / pack stages on a line | **No** — separate seams / `packaged` flag only on value-added batches |
| Bouquet value-added option | present (`PROCESSING_LINES.bouquet`, 4,200¢/kg); gated by owned line; cull refused |
| Caller-proof pricing at florist outlets | yes — no price arg admitted by schema; `cull` barred from `florist_direct` |
| Nightly decay on the live Night path | yes — `advanceStoredCropQuality` (agronomy) + `advancePostharvestNight` + `advanceProcessingNight` |
| Line cost/NAV | `buildPostharvestLine` posts 350,000¢ `equipment`/`cash` and a structure; `computeNav` counts the structure once |
| Bench gates a downstream sale | **No** — raw graded-at-harvest bunches sell at `florist_direct` without the bench (FG-05) |
| Runtime probe | not performed (no authorization) |
| Economics | bench destroys ~34¢/bunch (FG-03) |

## Report contents

- [verification.md](verification.md) — method, anchors, evidence classes, probe status
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [stages.md](stages.md) — stage index and headline outcomes
- [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md)
- [stage-02-intake-capacity.md](stage-02-intake-capacity.md)
- [stage-03-grading-florist-grades.md](stage-03-grading-florist-grades.md)
- [stage-04-cooling-packing.md](stage-04-cooling-packing.md)
- [stage-05-bouquet-option.md](stage-05-bouquet-option.md)
- [stage-06-caller-proof-pricing.md](stage-06-caller-proof-pricing.md)
- [stage-07-nightly-decay.md](stage-07-nightly-decay.md)
- [stage-08-costs.md](stage-08-costs.md)
- [stage-09-observation-enabling.md](stage-09-observation-enabling.md)
- [stage-10-nav-resale.md](stage-10-nav-resale.md)
- [stage-11-failure-recovery.md](stage-11-failure-recovery.md)
- [stage-12-profit-repeatability.md](stage-12-profit-repeatability.md)


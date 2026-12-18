# Stage 4 - Forced treatment

Question: does treating with honey on the hive really condemn lots and dock
standing? Source-verified; no runtime probe was run.

## What works

- `manage_bees treat` refuses a treatment with honey on the hive unless
  `force: true` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`
  598-612); `force` is an accepted argument on the tool surface
  (`src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`, line
  1328).
- The helpers are live and consequential:
  `src/farmbench/engine/operational-rule-helpers.ts#forcedTreatmentCondemnsLot`
  (94-96) returns true only with supers on, `#forcedTreatmentCondemnedKg`
  (38-55) converts that to kilograms, and `#forcedTreatmentStandingHit` returns
  `FORCED_TREATMENT_STANDING_HIT` 5 (38-39, 52-55).
- The action applies them: with `force` and honey, colony honey is zeroed, the
  residue flag is set, a balanced losses/inventory ledger entry is posted at the
  catalog honey price, and `buyerStanding` is reduced by 5
  (`registry-livestock-bees-actions.ts` 695-714, 732-763, 781-799). The forced
  case is covered at `tests/unit/runner/apiary-tools.test.ts` 220-319
  (expects `discardedHoneyKg: 2`, `standingHit: 5`, score 49 / band watch).
- `get_bee_treatment_guard` previews the consequences before the act:
  `condemns` from the same helper and `standingHit: condemns ? 5 : 0`
  (`src/farmbench/tools/livestock/bees.ts` 55, 73, 83).
- The residue flag is recoverable: `clear_honey_residue`
  (`src/farmbench/tools/registry/food-safety-residue-lab.ts` 444-465;
  `food-safety.ts#clearApiaryResidueViolation` 1048-1070) clears it after
  disposal or a persisted passing re-sample, and the forced action zeroes the
  honey so disposal is satisfied.

## Gaps for an agent

- **Standing hit without condemnation.** `standingHit` is `force ? 5 : 0`
  (line 714) even when `condemnedKg` is 0, while the guard reports 0. A forced
  treatment on an empty hive costs 5 points unseen (Medium, M3).
- The condemned honey's disposition is destruction only; discard versus
  processing is not offered as a choice (Low, unchanged from the prior report).
- `forcedTreatmentPenalty` is persisted on the entry and the seam but never
  read (Low, L5).

## Verdict

**Functional**: a forced treatment really condemns standing honey and docks
standing, and the state and ledger settle it. The defect is that the standing
charge is not conditioned on condemnation and disagrees with the guard (M3).

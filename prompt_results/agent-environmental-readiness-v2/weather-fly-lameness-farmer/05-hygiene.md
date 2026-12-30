# 05 — Hygiene

> Stage 5: barn hygiene, penalty settlement and whether hygiene actions mutate state.

## Design intent (docs)

- Barn hygiene rounds restore bedding, re-roll pests, and feed the disease-introduction multiplier: `lat.md/livestock-systems.md` §Predation and barn hygiene.
- Pen state (`ammoniaPpmForHerd`, `lamenessScoreForHerd`, `fleeceConditionGrade`) and `applyPenRemediation` are the recovery surface: `lat.md/livestock-systems.md` §Disposal compounding and pen recovery actions.
- `checkBarnHygiene` is stamped on the care ledger: `src/farmbench/engine/predation.ts#checkBarnHygiene` (anchored from `lat.md/livestock-systems.md`).

## What the code does (source-verified)

- `manage_predation action=register` → `predation.ts#registerPredation` (free) creates the seam with `beddingConditionPct: 90`, `pestCount: BASE_PEST_COUNT`.
- `manage_predation action=hygiene` → `predation.ts#checkBarnHygiene`:
  - cost `BARN_HYGIENE_COST_CENTS` (1,200) + bedding/clean task costs;
  - records `bedding` + `clean` care tasks;
  - sets `beddingConditionPct: 95`, re-rolls `pestCount` (0–5), stamps `lastHygieneDay`.
  - Returns `NOT_FOUND` when the herd is not registered.
- Night drift: `advancePredationNight` lowers `beddingConditionPct` by 1.5/night and creeps pests up (cap 8).
- Hygiene is consumed by:
  - `ammoniaPpmForHerd` (`livestock-husbandry.ts`) → `herdDiscipline` ammonia leg (≥25 ppm → 0.5 health + 0.0002 mortality);
  - `penConditionGainFactor(herd)` → feedlot gain multiplier;
  - `predationIntroductionMultiplier` → disease introduction hazard;
  - `care` ledger → welfare bedding score (`livestock-welfare.ts`), `beddingDryFor` (cold-wet), `winterBeddingShortfall`, and `careStatus`.
- `manage_livestock action=remediate_pen` → `applyPenRemediation`: 3,500c, sets `beddingConditionPct: 95` and stamps `clean` (one per phase); it is a no-op on herds without a predation seam.
- `predationAlerts` raises medium alerts for bedding < 60, pests ≥ 5, and hygiene > 14 days overdue (all `requires: 'manage_predation action=hygiene'`).

## Runtime probe (seed 1, current tree)

- `manage_predation` is registered in the tool catalogue; `checkBarnHygiene` mutates the herd seam to bedding 95 and re-rolls pests (source-verified; exercised by the existing hygiene tests).
- A herd constructed with `predation: { beddingConditionPct: 40, ... }` yields `ammoniaPpmForHerd` ≥ 25 → `herdDiscipline` adds 0.5 health + 0.0002 mortality (source-verified; `ammoniaPpmForHerd` is deterministic).
- Hygiene doesn't appear in `herdDiscipline`'s lameness leg: `lamenessScoreForHerd` has no `beddingConditionPct` read (see below).

## What works

- Hygiene is a real state mutation (not notice-only): it restores bedding, clears the ammonia risk, lowers the disease introduction multiplier and the feedlot pen gain penalty, and satisfies the bedding care ledger.
- The registered-herd requirement and the alerts make the gap discoverable.
- Night drift makes the loop recurring rather than one-shot.

## What is broken or missing for an agent

- **F4 (Medium):** hygiene does **not** feed the lameness penalty or `lamenessScoreForHerd`. The prompt's premise ("wet months drive footbath and lameness pressure ... barn hygiene") is only half-wired: `checkBarnHygiene` cannot lower a lameness score or offset the 0.25 wet-weather footbath penalty. In `herdDiscipline`, the only husbandry entry from hygiene is `ammoniaPpmForHerd`, and the lameness block is gated to `programme === undefined`.
- **Hygiene is mostly redundant with the care ledger for a responsible agent.** `checkBarnHygiene` records the same `bedding`/`clean` tasks an agent gets from `husbandry_task`; the penalty-free default (`beddingConditionPct = 90`) means an unregistered herd takes no ammonia or pen penalty at all. The "barn hygiene high to limit penalties" loop only exists if the agent opts in to the predation seam.
- **`remediate_pen` is silent without a predation seam** (returns the stamped state with no housing condition), and it is not in the herd status readout.
- **No hygiene readout in `get_herd_status`** (bedding %, pest count, last hygiene day) — only in `manage_predation action=status` and the alert list.

## Fixes

- **F4:** in `src/farmbench/engine/livestock-husbandry.ts#lamenessScoreForHerd` add a bedding/hygiene leg (e.g. +1 when `beddingConditionPct < 60`), and use `lamenessScoreForHerd` (not only the wet-footbath leg) for managed herds so crowding and disease points still apply.
- Surface bedding %, pest count and `lastHygieneDay` in `src/farmbench/tools/registry/foundation.ts#herdStatus` and in `HerdObservation` (paired with an `enablingTool: 'manage_predation action=hygiene'` when bedding < 60).
- Consider making `herdDiscipline` read `beddingConditionPct` for all herds (default 90 → no change) rather than only via the ammonia threshold, so hygiene has a direct husbandry effect.


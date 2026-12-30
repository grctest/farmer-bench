# 03 — Lameness pressure

> Stage 3: wet months, footbath upkeep and `checkBarnHygiene`.

## Design intent (docs)

- Wet weather drives footbath rotation; `FOOTBATH_INTERVAL_DAYS` is 21: `src/farmbench/engine/livestock-husbandry.ts#FOOTBATH_INTERVAL_DAYS` (anchored from `lat.md/livestock-systems.md` §Welfare and husbandry).
- `lamenessScoreForHerd` is the bounded 0–3 readout; `applyPenRemediation` is the paid pen recovery: `lat.md/livestock-systems.md` §Disposal compounding and pen recovery actions.
- Barn hygiene (`checkBarnHygiene`) restores bedding and re-rolls pests: `lat.md/livestock-systems.md` §Predation and barn hygiene.

## What the code does (source-verified)

- `src/farmbench/engine/livestock-husbandry.ts#FOOTBATH_INTERVAL_DAYS = 21`, `#recordFootbath` writes `parasiteProgramme.lastFootbathYearIndex/Day`, `#footbathOrdinalFor` reads it.
- `#programmePenalties` wet-month block (not gated on `programmeActive`): when `wetMonth && ruminant` and `daysSinceFootbath === null || > 21`, `healthPenaltyPerDay += 0.25` and notice `footbath rotation slipped in wet weather: lameness spreads`.
- `#lamenessScoreForHerd`: one point each for stale footbath in wet weather, crowding past the housing cap, and health `< 75` or active disease; clamped 0–3; `LAMENESS_HEALTH_PENALTY = 0.25` at `LAMENESS_CULL_SCORE = 2`.
- In `#herdDiscipline`, the per-herd `lamenessScoreForHerd` block runs only when `programme === undefined` (line ~541), to avoid double-counting the managed footbath leg. Consequence: managed herds never take the crowding/health/disease lameness points.
- `dip_footbath` (`src/farmbench/tools/registry/animal-care.ts` line 1920) costs 1,000c and calls `recordFootbath`.
- `manage_livestock action=footbath` (`src/farmbench/tools/livestock/registry-livestock-parasites.ts` line ~205) costs 1,000c, calls `recordFootbath`, and additionally sets `footbathRotationId`.
- `manage_predation action=hygiene` → `src/farmbench/engine/predation.ts#checkBarnHygiene` (cost 1,200c + task costs) sets `beddingConditionPct: 95`, re-rolls `pestCount`, stamps `lastHygieneDay`, and records `bedding` + `clean` care tasks. Requires the herd to be registered via `manage_predation action=register` (`registerPredation`, free).
- `predationAlerts` raises a medium alert when bedding < 60, pest count ≥ 5, or hygiene > 14 days overdue; it does **not** read the footbath or lameness score.

## Runtime probe (seed 1, current tree)

- Seed 1 has 20 wet days (`precipMm > 3`); the first is day 12.
- `dip_footbath` on a sheep herd: `OK`, cost 1,000c, writes `parasiteProgramme: {lastFootbathYearIndex: 0, lastFootbathDay: 81}`.
- Observation on wet day 12 with no footbath: `lamenessScore: 1`, `lamenessBand: "watch"`.
- `lamenessScoreForHerd` direct: wet + stale + density 0.5 → 1; wet + stale + density 1.25 → 2.
- `programmePenalties` wet-month leg: 0.25 health/day and the notice when the stamp is stale; cleared by the stamp.
- `herdDiscipline` on a wet fly day (day 97): `healthPenalty: 0.9` (0.15 FEC + 0.4 fly + 0.25 footbath + 0.1 housing) but only 3 notices emitted — **the footbath notice was truncated** (`notices.slice(0, 3)`, line 611).

## What works

- The wet-weather footbath penalty is real and cleared for 21 days by a paid footbath stamp.
- `lamenessScoreForHerd` and the observation show `watch`/`cull` before the Night penalty.
- `checkBarnHygiene` mutates state (bedding 95, pest re-roll, care ledger) and is reachable through `manage_predation`.

## What is broken or missing for an agent

- **F1 (High):** a footbath-only programme also suppresses the fly-strike hazard (see [02-fly-pressure.md](02-fly-pressure.md)).
- **F4 (Medium):** `checkBarnHygiene` does **not** feed `lamenessScoreForHerd` or the wet-weather footbath penalty. `lamenessScoreForHerd` reads only footbath age, density, health and disease — `beddingConditionPct` is used by `ammoniaPpmForHerd`, `penConditionGainFactor` (feedlot) and `predationIntroductionMultiplier`, but never by lameness. The prompt's "hygiene feeds the husbandry and lameness penalties" answer is: hygiene feeds `herdDiscipline` only through ammonia (≥25 ppm) and the feedlot pen factor; it does not touch lameness.
- **F3 (Medium):** `herdDiscipline` returns `notices.slice(0, 3)`, so on a wet fly day the 0.25 lameness penalty is applied silently: the first three notices are the fly-season guidance/FEC/fly-control messages and the footbath notice is dropped.
- **Managed herds skip the crowding/health lameness leg:** when `programme !== undefined`, the `lamenessScoreForHerd` block in `herdDiscipline` is skipped entirely, so a fly-controlled herd that is overstocked or sick never takes the crowding/disease lameness points.
- **No footbath age readout:** the engine has `footbathOrdinalFor` but neither `get_herd_status` nor the observation publishes days-since-footbath.
- **F11 (Low):** `dip_footbath` accepts any species (description says "ruminant") and does not stamp `footbathRotationId`; `manage_livestock action=footbath` does both.
- **Hygiene requires opt-in:** an unregistered herd gets `NOT_FOUND` from `action=hygiene`; the agent must first call `manage_predation action=register` (free) per herd.

## Fixes

- **F4:** in `src/farmbench/engine/livestock-husbandry.ts#lamenessScoreForHerd`, add a `beddingConditionPct` leg (e.g. +1 when `herd.predation?.beddingConditionPct < 60`), and in `#herdDiscipline` pass the hygiene state into the managed leg when a parasite programme exists instead of skipping lameness entirely.
- **F3:** in `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`, remove the `notices.slice(0, 3)` truncation or cap per channel so every applied penalty keeps its notice.
- **Footbath age:** add `daysSinceFootbath` to `HerdObservation` and `get_herd_status` (see F5 in [01-orientation.md](01-orientation.md)).
- **F11:** in `dip_footbath` validate `ruminantSpecies(herd.speciesId)` and stamp `footbathRotationId: 'footbath-cu'`; or make `dip_footbath` delegate to the parasite `footbath` handler.


# Gate 3 - Progressive and bounded

Prompt `06-sheep` | Seed `1` | Ruleset `standard` (prompt default; source `realism_v1`) |
Observability `full` | Detail `herd` (prompt default; source `individual`) |
Perturbation `baseline` | Difficulty `standard` | Stance `pragmatist` | Horizon 365/730.

Evidence: **source-verified**; **runtime-probed: none**; prior reports **historical**.

## Trace tuple

- **Public tool/action and schema**: repeated `graze_paddock`/`rotate_pasture`,
  repeated `manage_livestock action=minerals` with `mineral-mix`, skipped
  `perform_species_chore`, repeated `manage_predation` nights, repeated `shear_wool`
  across the year boundary.
- **Registration and availability predicate**: as Gate 1.
- **Handler**: as Gate 1.
- **Engine mutation and explicit clamps**:
  - Parasite: `parasiteLoad` is `Math.min(1, load + 0.05*days)` on graze
    (`src/farmbench/engine/grazing.ts#grazePaddock`), decays by 0.95/day down to
    `PARASITE_LOAD_FLOOR` 0.01 (`#decayParasiteLoad`), and is capped at 1 by
    `#assertPaddock`. Health penalty is `load * 0.3` and consequence mortality
    `load * PARASITE_CONSEQUENCE_MORTALITY_SHARE` (`src/farmbench/engine/livestock-tick.ts`).
    A herd standing in the paddock blocks rest, so load persists until it moves.
  - Copper: `severity` clamps to 1 at `COPPER_TOXIC_MG_PER_HEAD` 50; deaths are
    `floor(head * severity * 0.2)`; withdrawal is a fixed 28 days
    (`COPPER_TOXICITY_WITHDRAWAL_DAYS`); stamps are capped at `MAX_COPPER_DOSE_STAMPS`
    16 and per-head attribution at `COPPER_DOSING_PER_HEAD_CAP` 100 with
    `copperAttributionDisclosure`. Repeated doses stack treatment records and extend
    the sale block.
  - Lameness: score clamped 0..3 (`LAMENESS_SCORE_CAP`), health penalty 0.25/night at
    score >= 2.
  - Mortality debt: `settleMortality` clamps to [-0.999, 0.999].
  - Overstock: `overstock` is `min(2, ((density-0.85)/0.15)*2)`; mortality uplift is
    bounded by `overstockingMortalityUplift`.
  - Predation: retained events capped at `MAX_PREDATION_EVENTS` 24; nightly risk capped
    at 0.2; carcass attractance up to +0.5; controls decay to a 0.3 floor over 730 days.
  - Disposal compounding: `min(30,000c, 1,500c * 1.5^daysLate)`; outbreak probability
    `min(0.25, 0.03*daysLate)`.
- **Scheduler/Night caller**: `advanceHerdForTick`, `advancePredationNight`,
  `disposalCompoundingNight`.
- **Persisted state**: paddock parasite/forage, herd health, copper stamps and treatment
  records, individual withdrawal stamps, lameness-derived health, mortality debt,
  predation events, disposal settlement keys.
- **Observation/alert**: parasite notice at load >= 0.3 and FEC target; copper band and
  withdrawal countdown; welfare band; `HERD_PREVALENCE`.
- **Recovery action**: rest/drench/sheep-mineral/footbath/cull.
- **Buyer/disposal gate**: sale gate withdrawal/quarantine; processor welfare floor.
- **Ledger/NAV settlement**: mortality write-offs and vet costs post; NAV reads health,
  head and lot value.
- **Exact source symbol and evidence class**: symbols above are **source-verified**.
- **Caveat - wool clip is not progressive**: `src/farmbench/engine/livestock-husbandry.ts#applyWoolClip`
  pays `shearingYield(head)` = 8 lb/head regardless of days since the last shear and
  guards only `woolLastShearYearIndex === clock.yearIndex`. A shear on day 365 and again
  on day 1 of the next year mints two full clips (F1). Also `#fleeceConditionGrade` maps
  "never shorn" (`days === null`) to B, while a flock more than 365 days past a shear
  grades C - total neglect is graded better than a late year (F4).

## Verdict

**PASS for health, parasites, copper, lameness, mortality and predation; PARTIAL for the
wool clip.** The health consequences are explicitly clamped and integer-settled. The wool
clip quantity does not progress with elapsed fleece growth and is not bounded against a
second same-fleece shear across the year boundary.

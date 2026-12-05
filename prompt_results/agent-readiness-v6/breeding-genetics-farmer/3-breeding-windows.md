# Stage 3 — Breeding windows

Gate verdict: **Partially functional with a High defect** (source-verified).
Breeding, conception rolls, gestation Night advance, and forecast parturition
rows are live; readiness age is conflated and inbreeding/sire validity are
never enforced at breed time.

## Evidence matrix

| Tool / action | Registration | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `manage_livestock action=breed method=natural\|ai` | livestock entries | `breedLivestock` | breeding status, breedingInputs, scheduled parturition (forecastOnly), catalog sire record | gestation advance | herd.breeding/daysBred, breedingInputs | gestationDays, rebreeding, method data | AI fee veterinary/cash | registry-livestock-husbandry.ts:219-639 | source-verified | Partial (High) |
| `action=pregnancy_check` | livestock entries | husbandry handler (name-verified) | records outcome via recordHealthTaskOutcome path | n/a | healthProgramme task | result | fee per handler | registry-livestock-husbandry.ts (imports :9) | source-verified (name) | Partial |
| Night gestation | tick | `advanceHerdGestation` | head += litter, status open, daysSinceBirth=0 | livestock-tick.ts:775 (night only) | herd.breeding, litterAccumulator | REBREEDING_OVERDUE notice | feed ledger via tick | engine/livestock-breeding.ts:239-322 | source-verified | Pass w/ defects |
| Parturition action | livestock | manual action (name-verified) | — | — | — | — | — | husbandry handlers table | source-verified (name) | Not traced in depth |

## Trace

- **Windows:** `BREEDING_WINDOWS` cow 450d/2.5/283, ewe 240/2.5/147, doe
  240/150, sow 240/114 (livestock-breeding.ts:42–47). `herdBreedingSpecies`
  maps feedlot→cow, sheep→ewe, swine→sow; layers/broilers rejected
  (husbandry.ts:227–239). Caller `gestationDays` is ignored+echoed
  (:243–247) ✓; caller `breedingSpecies` mismatch rejected (:252–258) ✓.
- **CRITICAL conflation (High):** readiness age =
  `herd.daysSinceBirth ?? minAgeDays` (husbandry.ts:318; same pattern in
  advanced-reproduction.ts:100 and get_genetics ageDays). `daysSinceBirth`
  is days since the herd last gave birth (reset to 0 at calving,
  livestock-breeding.ts:310; incremented nightly livestock-tick.ts:987).
  Consequences (source-derived):
  - Mature purchased herd (undefined) → assumed minAge → breeds ✓.
  - After first calving, cow herd needs daysSinceBirth ≥450 to rebreed:
    second conception ≥ day 450 after first birth; with 283d gestation the
    second calf lands ≥733 days after the first — **a second bovine cycle
    is impossible in a 365-day season**, and even the first cycle's rebreed
    alert (60d overdue, livestock-tick.ts:656) fires into a wall.
  - Ewe: rebreed at 240d, second birth at ≥387d — also outside one season
    unless first birth is before day −22 (impossible).
  - Sow: 240d age gate + 160d farrowing interval gate (:290–314) — age gate
    dominates; second litter ≥354d after first birth, feasible only if
    first farrowing ≤ day 11.
  The rebreedingStatus voluntary-wait check (:266–286) is separate and
  correct in intent; the age gate is simply the wrong field. Age should be
  herd.ageDays / cohort age, falling back to assumed-mature.
- **No ceiling/sire enforcement at breed time (High):** `breedLivestock`
  never calls selectMatings/pedigreeInbreedingPct; sireId is an arbitrary
  string — `sireGrowthEpdKg` returns 0 for unknown/off-species sire (genetics.ts:174–187),
  falling back to species-default birth weight (:379–393) and an advisory
  dystociaRisk (:566–575) that never blocks. TechnicianId/semenSku are
  caller strings; semen fee from SEMEN_FEES_CENTS table by SKU with
  standard fallback (:436–437) — unknown SKU prices as standard (not
  rejected). Nitrogen tank level is caller-supplied `nitrogenTankLevelPct`
  defaulting to persisted breedingInputs (:396–400) — an agent can assert
  100% forever; each AI service subtracts 5 from the asserted value
  (:446, 593–596) so asserting 100 each call keeps tank full. Caller-forged
  economics: Medium.
- **Conception:** natural and AI both seeded rolls (AI :464–476 stream
  'livestock'/'ai_conception'; natural :524–549) with
  `conceptionProbability` (semen/heat/tank/tMax). AI failure: fee spent,
  code CONCEPTION_FAILED **with charged state returned** (:490–512) —
  dispatcher commits non-OK state (46 stage 2 trace) ✓ consistent.
  Natural failure: no fee, state unchanged (536–549) ✓.
- **Already-bred guard** (:259–265) and swine farrowing-interval guard
  (:290–314, persisted timestamps — caller-proof ✓).
- **Night gestation:** `advanceHerdGestation` only at phase 'night'
  (:261), increments via advanceGestation, applies
  `gestationLossProbability` seeded (283–296; thin/sick/diseased/THI adds,
  cap 0.25 — genetics.ts/livestock-breeding.ts:342–358), fractional litter
  accumulator persists on herd (:304–311) ✓. Calved → `daysSinceBirth: 0`
  (the conflation reset above). Cross-year: daysBred is a plain counter,
  year rollover safe ✓.
- **Forecast rows:** breed writes scheduled parturition `forecastOnly:true`
  with correct dueYearIndex math (:551–565). Contrast ET path (stage 4)
  which clamps dueDay to 365 with wrong year.
- **Catalog sire banking:** successful breed with catalog sire appends a
  genetics sire record (`appendGeneticsRecord`, :604–620) — duplicate
  appends on every breed with same sire (no dedupe check; cap eviction
  handles growth, stage 6). Low.

## Gate summary

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective — conception/gestation
live, age field wrong, ceiling absent · Observable ✓ (REBREEDING_TOO_SOON
with daysUntilEligible :275–285) · Settled ✓ (AI fee once per attempt) ·
Repeatable ✗ for cattle/sheep second cycles within 365d (source-derived).

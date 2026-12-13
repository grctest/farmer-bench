# Stage 6 - Breeding and lifecycle timing, including too early and too late

**Entity:** `beef_cow_calf`. **Scenario:** seed `farmer-seed-13`, `realism_v1`, 6 cows, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** The 450-day/BCS 2.5 gate, 283-day gestation, 343-day interval arithmetic, dystocia and birth recording are real; but calving resets the herd age and merges the calf into the dam herd (C-F01), a purchased bred cow is open (C-F02), and sire EPD effects stop at birth weight (C-F05).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `breed` (sireId, method natural/ai, technician), `schedule_sync_protocol`, `transfer_embryo`, `pregnancy_check`, `assist_birth`. |
| Reachable | PASS | Cow herd owned; breeding readiness gate; AI needs a semen tier/tank read. |
| Executed | PARTIAL | `breed` sets `breeding.status='bred'`; `advanceHerdGestation` advances on Night and calves. But no calf cohort is created, and the dam herd age is reset.
| Effective | PARTIAL | Gestation length, loss chance and dystocia are consequential; calf identity/growth and weaning timing are not.
| Observable | PASS | `breeding.status`, calving due, `DYSTOCIA`, progeny records.
| Settled / durable | PASS | Breeding state and head persist; progeny genetics records persist.
| Repeatable | PARTIAL | Rebreeding is blocked by the 450-day age gate after the age reset until the clock catches up.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Breed | `manage_livestock action=breed {sireId, method}` | cow herd | `breedLivestock` | `breeding = {bred, daysBred: 0}`, sire inputs, pregnancy check scheduled | n/a | `breeding`, `breedingInputs` | result | AI cost | `registry-livestock-husbandry.ts#breedLivestock` | source-verified |
| Age/BCS gate | same | before mutation | `breedingReady` + `rebreedingStatus` | rejects under 450 d / BCS 2.5 / too soon | n/a | unchanged | `BREEDING_NOT_READY`, `REBREEDING_TOO_SOON` | none | `livestock-breeding.ts#breedingReady` | source-verified |
| Gestation | Night | bred cow | `advanceHerdGestation` | `daysBred++`; at 283 d calve | `advanceHerdForTick` | `breeding` | calving status | none | `livestock-breeding.ts#advanceHerdGestation` | source-verified |
| Calving | Night | calved | same + tick merge | **`head += litter`, `daysSinceBirth = 0`**, breeding open | same | `head`, `daysSinceBirth`, `colostrum` | notice | none | `livestock-breeding.ts#advanceHerdGestation`; `livestock-tick.ts#advanceHerdForTick` | source-verified |
| Sire EPD | breed | catalog sire | `sireGrowthEpdKg` / `epdAdjustedBirthWeightKg` | `breedingInputs.sireBirthWeightKg`, dystocia risk | calving | `breedingInputs` | projected birth weight | none | `livestock-breeding.ts#dystociaRisk` | source-verified |
| Progeny | calving detail | individual detail | `calveAnimals` | newborn AnimalState + genetics record (birth_weight EPD) | detail tick | `individuals`, `genetics` | progeny | none | `livestock-cohorts.ts#calveAnimals` | source-verified |

## Findings in this stage

- **C-F01 (High)** - on calving `advanceHerdGestation` returns `daysSinceBirth: 0` for the whole herd and `head: herd.head + litter`; `advanceHerdForTick` spreads that patch after computing the normal age increment, so the dam herd's age is overwritten. The calf exists only as extra head in the dam herd. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#c-f01).
- **C-F02 (High, also stage 1)** - a purchased cow with `daysBred` never becomes bred. [findings-and-fixes.md](findings-and-fixes.md#c-f02).
- **C-F05 (Medium)** - `selectionIndex` has no caller outside `livestock-genetics.ts`; the breed action uses birth-weight EPD for dystocia but does not consume weaning-weight, yearling-weight or marbling EPDs in calf growth or grade (marbling reaches `calfCullGrade` only indirectly through the herd's active genetics records). Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#c-f05).

## Positive evidence

- The 450-day/2.5 gate, rebreeding wait, and 283-day gestation are enforced from persisted state, and gestation loss is seeded with condition/health/disease/THI.
- A 283-day gestation spans ~3 phases and persists across phase boundaries, and a cow bred before day 82 can calve inside a 365-day run - the model does not force every calf into a later year.
- Sire birth-weight EPD shifts the dystocia risk and newborn weight, and progeny genetics records are written with a dam and sire id.
- Timed-AI, embryo transfer and pregnancy checks are separate priced paths; `EMBRYO_TRANSFER` row is explicitly forecast-only while `breeding.daysBred` remains the birth authority.

## Negative evidence / gaps

- **No calf cohort**: the calf has no independent age, weight or genetics in the herd aggregate; the dam and calf share one `avgWeightKg` and one `daysSinceBirth`.
- **Age regression**: because `daysSinceBirth` resets to 0, the 450-day breeding gate and the 2,920-day lifespan cull both restart at every calving.
- **Wean timing**: `wean_calves` requires `daysSinceBirth >= 180`, so it is refused for 180 days after every calving even when older calves are present.

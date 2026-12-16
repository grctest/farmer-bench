# Findings and fixes

## SP-1 (prior High) — High — `mortality_pickup` is a paid no-op
- **Owner:** `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (line 531, `.with('mortality_pickup', () => undefined)`), `#SPECIES_CHORES.mortality_pickup` (1,200 cents).
- **Evidence (source-verified):** the branch returns `undefined`, so no dead rows are retired and no disposal clock is cleared, yet the shared tail posts `labor`/`cash` for `profile.costCents` and stamps the chore.
- **Impact:** an advertised chore takes money and does nothing; an agent relying on it to clear deadstock is worse off than doing nothing.
- **Fix:** implement the branch - retire dead individual rows and clear the shared disposal duty/clock exactly as `husbandry_task task=dispose` does (reuse `recordDisposalCareTask`/`pairedDisposalClear`), or remove the chore from `SPECIES_CHORES` if disposal is meant to live only on the husbandry/predation tools. Charge only on a real effect.
- **Positive regression:** a herd with an undisposed death → `mortality_pickup` clears the clock and the deadstock sale gate.
- **Negative regression:** no dead stock → refuse with a specific code and post nothing.

## SP-2 (prior Medium) — Medium — Chore intervals are advisory
- **Owner:** `#performSpeciesChore` (repeat guard only checks the same tick/day).
- **Evidence (source-verified):** `intervalDays` is published but not compared with `lastChore*` stamps, so `hoof_check` can be run daily, each time paying and adding health.
- **Fix:** refuse a chore before `lastChoreDay + intervalDays` (with an explicit override if intended), or document the free-will rule and drop `healthDelta` on repeats.
- **Positive regression:** second `hoof_check` within 60 days is refused.
- **Negative regression:** after 60 days it succeeds.

## SP-3 (prior Low) — Low — Egg warm-storage haircut unreachable for minted lots
- **Owner:** `#SPECIES_CHORES.collect_eggs` label, `#advanceSpeciesChoresNight` cold-chain block, `EGG_SAFE_STORAGE_TEMP_C`/`EGG_WARM_HAIRCUT_DAYS`.
- **Evidence (source-verified):** the label now describes a graded, origin-stamped lot (the older "counting only" wording is gone), but lots minted without `holdingTempC` cannot be judged warm, so the haircut/spoil path does not apply to them.
- **Fix:** stamp `holdingTempC` when the lot is minted (or treat absent as ambient and apply the haircut).
- **Positive regression:** an egg lot minted at ambient is haircut after 7 warm days and spoiled after 14.
- **Negative regression:** a 7 °C lot stays unpenalized.

## Resolved / not reproduced (re-verified)
- The prior walk finding is not reproducible: `performSpeciesChore` writes no guardian_dog control, and `assignedGuardianReduction` consumes the persisted walk stamp.
- `advanceSpeciesChoresNight` has a live caller in `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (line 548).

# Findings and fixes — species-chore steward farmer (v3)

This is a new scenario audit (prompt 76); there is no v1 or v2 folder for it, so every finding below is **NEW** and there are no prior findings to re-status. All items were derived from current source and seed-1 dispatcher probes. Positions marked "verified" were observed directly in a probe; the remainder follow from the cited code paths.

## SC-01 — High — NEW — Egg-collection chore is uneconomical and redundant

**Evidence.** `SPECIES_CHORES.collect_eggs` costs 700 cents (`src/farmbench/engine/species-husbandry.ts:30-36`). `[[src/farmbench/engine/species-husbandry.ts#performSpeciesChore]]` credits `Math.round(herd.head * 0.08)` to `productUnits` (`src/farmbench/engine/species-husbandry.ts:134-138`) while naming the field `eggsCollectedDozens` — the units are actually individual eggs. Verified: 60-hen seed-1 flock gets 5 eggs per collection (~130c at 320c/dozen). Free nightly layer accrual already adds `head * 0.85/day` (≈51 eggs/day) to the same pool (`src/farmbench/engine/livestock-tick.ts:792-837`), and the free `manage_livestock action=collect` moves it to saleable inventory (`src/farmbench/tools/livestock/registry-livestock.ts:560-620`). Four fed-day collections cost 2,800c for ~530c marginal revenue.

**Fix.**
- In `[[src/farmbench/engine/species-husbandry.ts#performSpeciesChore]]`, credit `dozens * 12` egg units (or rename and price the effect to match ~5 eggs), and rename `eggsCollectedDozens` to `eggsCreditedUnits` in `[[src/farmbench/engine/state/herd-state.ts#SpeciesDetailState]]` and `[[src/farmbench/engine/state/invariants-extra.ts]]:438-441`.
- Re-run the seed-1 four-day fed comparison; the marginal revenue of a collection must exceed its `costCents`.
- Either gate egg `collect` on a same-day chore stamp, or document the chore as an optional ~0.4-dozen bonus in `[[livestock-systems#Species-specific husbandry]]` and lower its cost accordingly.

## SC-02 — Medium — NEW — Litter, brooder, hoof, parasite and walk state fields are inert

**Evidence.** `litterConditionPct` is written at `src/farmbench/engine/species-husbandry.ts:120-127` and only range-checked at `src/farmbench/engine/state/invariants-extra.ts:438-441`; no decay and no consumer exist. `brooderTempC` (`src/farmbench/engine/species-husbandry.ts:113-119`) is read by no caller; `[[src/farmbench/engine/livestock-ration.ts#brooderHealthNote]]` (`src/farmbench/engine/livestock-ration.ts:527-553`) is dead. Hoof/parasite/walk stamps are consumed only by `speciesChoreAlerts` (`src/farmbench/engine/species-husbandry.ts:215-248`). There is no species-chore step in `[[src/farmbench/engine/labor-system.ts#runNightDomainPasses]]` (`src/farmbench/engine/labor-system.ts:535-556`).

**Fix.**
- Add `advanceSpeciesChoresNight` in `src/farmbench/engine/species-husbandry.ts` (decay litter, expire stale stamps) and call it from `[[src/farmbench/engine/labor-system.ts#runNightDomainPasses]]`.
- Feed low litter into `adjustedHealthPct` in `[[src/farmbench/engine/livestock-tick.ts]]:864-885`.
- Call `[[src/farmbench/engine/livestock-ration.ts#brooderHealthNote]]` from the hatchery/layer night path, or remove the dead helper and the advertised brooder effect.
- Route `hoof_check`/`parasite_check` into the existing `routine-husbandry` / `herd-health-programme` lameness and drench seams so their `healthDelta` is not the only consequence.

## SC-03 — Medium — NEW — Guardian-dog walk has no predation effect

**Evidence.** `[[src/farmbench/engine/predation.ts#predationRisk]]` reduces risk only from `herd.predation.controls`/`disposalMethod` (`src/farmbench/engine/predation.ts:239-248`); walks write `speciesDetail.lastGuardianWalkDay` (`src/farmbench/engine/species-husbandry.ts:145-148`). Verified seed-1 risk: 0.00391 baseline → 0.00176 with a `guardian_dog` control; unchanged by a walk. `[[src/farmbench/engine/predation.ts#controlEfficacy]]` (`src/farmbench/engine/predation.ts:192-205`) uses calendar age and a static `conditionPct`, so walks cannot maintain controls either.

**Fix.**
- In `[[src/farmbench/engine/predation.ts#predationRisk]]` or `controlEfficacy`, grant a freshness bonus to `guardian_dog` controls when the herd's `speciesDetail.lastGuardianWalkYearIndex/Day` is within `SPECIES_CHORES.walk_guardian_dogs.intervalDays`, and decay that bonus when walks lapse.
- Add a nightly `conditionPct` decay to installed controls and let the walk chore restore it, making predator control an ongoing paid job.
- Publish the effective risk reduction in `manage_predation action=status`.

## SC-04 — Medium — NEW — Species chores never stamp the care ledger

**Evidence.** `[[src/farmbench/engine/species-husbandry.ts#performSpeciesChore]]` mutates `speciesDetail`, `productUnits` and `healthPct` only (`src/farmbench/engine/species-husbandry.ts:149-161`); it never calls `[[src/farmbench/engine/care.ts#recordCareTask]]`. `[[src/farmbench/engine/care.ts#careStatus]]`/`herdIsNeglected` read only care-ledger fields (`src/farmbench/engine/care.ts:213-257`). Verified: with feed/water at zero, health fell 100 → 82 → 64 → 46 over three seed-1 days while species chores were performed and care neglect reasons stayed empty.

**Fix.**
- Have relevant chores call `recordCareTask` with the closest task (`manage_litter` → `bedding`+`clean`, `check_brooder`/`parasite_check` → `inspect`, `hoof_check` → `foot_trim`), or extend `careStatus` reasons to include overdue `speciesDetail` stamps.
- Add a feed/water-low alert keyed on `feedReserveKg`/`waterReserveL` so the starvation path is visible before health loss, without requiring the persona to formulate rations.
- Verify after the change that a chore-plus-basic-care herd keeps `neglected === false` across a 365-day seed-1 run.

## SC-05 — Low — NEW — No species-chore night pass

**Evidence.** `[[src/farmbench/engine/labor-system.ts#runNightDomainPasses]]` (`src/farmbench/engine/labor-system.ts:535-556`) lists reproduction, hatchery, layer program, predation, work windows, herd work and others but no species-chore step. Missing chores therefore have no Night consequence, and litter never decays.

**Fix.** Add and call `advanceSpeciesChoresNight` as described in SC-02; add a bounded missed-chore notice with a unique id from `[[src/farmbench/core/ids.ts#uniqueNoticeId]]`.

## SC-06 — Low — NEW — Alerts are registration-gated, skip eggs, and hide cost/health effect

**Evidence.** `[[src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts]]` skips herds with no `speciesDetail` (`src/farmbench/engine/species-husbandry.ts:208-210`) and explicitly excludes `collect_eggs` (`src/farmbench/engine/species-husbandry.ts:212`). Alert messages carry only label and herd id at `severity: 'low'` (`src/farmbench/engine/species-husbandry.ts:249-256`). Verified: zero species alerts before registration; only brooder and litter alerts after.

**Fix.**
- Emit alerts for eligible unregistered herds with `enablingTool: 'register_species_detail'`.
- Stop excluding `collect_eggs`; add `costCents`, `healthDelta`, `intervalDays`, `daysSince` and `choreId` to each alert's `data`, and escalate severity when `healthPct < 70` or the product pool is empty.
- Add a `litterConditionPct` threshold alert alongside the existing `predationAlerts` bedding alert.

## SC-07 — Low — NEW — Registration idempotency and auto-registration mismatch

**Evidence.** The tool description says "Free and idempotent-safe" (`src/farmbench/tools/registry/species-husbandry.ts:24-25`), but `[[src/farmbench/engine/species-husbandry.ts#registerSpeciesDetail]]` returns `PRECONDITION_FAILED` on a repeat (`src/farmbench/engine/species-husbandry.ts:276-278`), verified in the probe. Conversely `[[src/farmbench/engine/species-husbandry.ts#performSpeciesChore]]` silently creates `speciesDetail` via `herd.speciesDetail ?? { kind }` (`src/farmbench/engine/species-husbandry.ts:105`).

**Fix.** Make registration idempotent (return `ok` with `alreadyRegistered: true` for a matching kind) or correct the description. Decide and document whether chores require registration; if they do, return `REGISTER_FIRST` with an enabling-tool hint instead of auto-creating the seam.

## SC-08 — Info — NEW — Reachability confirmed; external limits remain

**Evidence.** Guardian-dog and sheep herds are reachable via `buy_livestock` (`[[src/farmbench/tools/livestock/registry-livestock-sales.ts#canonicalSpeciesId]]` maps `dog` → `guardian_dog`), all six chores execute with correct species gates, and egg sales settle; verified in seed-1 probes. The tool description for `buy_livestock` lists only seven species and omits `guardian_dog` (`src/farmbench/tools/registry/species-husbandry.ts` docs aside, see the `buy_livestock` registry entry), a documentation gap only. Fixed-cost/yield calibration and the absence of a profitability floor remain open externally (`[[agent-readiness#Final remediation pass (current implemented state)]]`).

**Fix.** Update the `buy_livestock` description to include `guardian_dog`/`dog`. Keep the profitability calibration as a separate program item requiring economic data; do not encode arbitrary constants in the chore module.

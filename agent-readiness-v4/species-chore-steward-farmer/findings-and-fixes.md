# Findings and fixes — species-chore steward farmer (v4)

Statuses re-derived against current source on 2026-11-24. v3 findings were consulted; all seven v3 stage docs were read, and each finding was re-opened in current code. The seed-1 chore probe is under `/tmp/opencode/v4-probe2.ts`. No v3 fix landed for this persona, so every v3 finding is re-confirmed still-open; no status is NEW or REGRESSED.

## Ranked findings

### SC-01 — High — still-open — egg-collection chore is uneconomical and redundant

**Evidence.** `SPECIES_CHORES.collect_eggs` costs 700 cents (`src/farmbench/engine/species-husbandry.ts:30-36`). `performSpeciesChore` credits `Math.round(herd.head * 0.08)` units under the misleading name `eggsCollectedDozens` (`:134-138`) — five units for a 60-hen flock. Seed-1 probe: `perform_species_chore {choreId:'collect_eggs'}` → `costCents: 700`; `get_species_status` → `eggsCollectedDozens: 5`. Free nightly layer accrual already adds ~51 eggs/day (`src/farmbench/engine/livestock-tick.ts:792-837`) and the free `manage_livestock action=collect` moves them to inventory.
**Exact fix.** Credit `dozens * 12` egg units (or rename/price the effect to ~5 eggs), rename `eggsCollectedDozens` to `eggsCreditedUnits` in `SpeciesDetailState` and `src/farmbench/engine/state/invariants-extra.ts:438-441`, and require the marginal revenue of a collection to exceed `costCents` in a four-day seed-1 comparison.

### SC-02 — Medium — still-open — chore state fields are inert

**Evidence.** `litterConditionPct` is written at `species-husbandry.ts:120-127` and only range-checked in `invariants-extra.ts`; `brooderTempC` (`:113-119`) has no consumer; hoof/parasite/walk stamps are read only by `speciesChoreAlerts` (`:215-248`). `src/farmbench/engine/labor-system.ts#runNightDomainPasses` has no species-chore step.
**Exact fix.** Add `advanceSpeciesChoresNight` to `species-husbandry.ts` (decay litter, expire stamps), call it from `runNightDomainPasses`, feed low litter into `livestock-tick.ts` health, and route hoof/parasite into the existing lameness/drench seams.

### SC-03 — Medium — still-open — guardian walk has no predation effect

**Evidence.** `predationRisk` (`src/farmbench/engine/predation.ts:244-282`) reduces risk only from `herd.predation.controls`/`disposalMethod` via `controlEfficacy` (`:229`); no code in `predation.ts` reads `lastGuardianWalkDay`, which `performSpeciesChore` writes at `species-husbandry.ts:145-148`.
**Exact fix.** Grant a freshness bonus to `guardian_dog` controls when the last walk is within `SPECIES_CHORES.walk_guardian_dogs.intervalDays`, decay control efficacy nightly, and publish the effective reduction in `manage_predation action=status`.

### SC-04 — Medium — still-open — chores never stamp the care ledger

**Evidence.** `performSpeciesChore` mutates `speciesDetail`, `productUnits` and `healthPct` only (`species-husbandry.ts:149-161`); it never calls `care.ts#recordCareTask`. `careStatus`/`herdIsNeglected` read only care-ledger fields. Current `get_herd_status` `care.reasons` in a seed-1 probe listed `feed_reserve_empty`/`water_reserve_empty` — a chore-perfect herd with no feed/water still starves, and missed chores never raise a neglect flag.
**Exact fix.** Have chores call `recordCareTask` (`manage_litter`→bedding+clean, `check_brooder`/`parasite_check`→inspect, `hoof_check`→foot_trim), add a feed/water-low alert keyed on reserves, and verify `neglected === false` across a chore-plus-care 365-day seed-1 run.

### SC-05 — Low — still-open — no species-chore night pass

**Evidence.** `src/farmbench/engine/labor-system.ts#runNightDomainPasses` lists reproduction, hatchery, layer, predation, work windows and herd work but no species-chore step; missing chores have no Night consequence and litter never decays.
**Exact fix.** Add and call `advanceSpeciesChoresNight` with a bounded missed-chore notice using `uniqueNoticeId` (`src/farmbench/core/ids.ts#uniqueNoticeId`).

### SC-06 — Low — still-open — alerts registration-gated, skip eggs, hide effects

**Evidence.** `speciesChoreAlerts` skips herds with no `speciesDetail` (`species-husbandry.ts:208-210`), explicitly excludes `collect_eggs` (`:212`), and emits only label/herd id at `severity: 'low'` (`:249-256`).
**Exact fix.** Emit alerts for eligible unregistered herds with `enablingTool: 'register_species_detail'`; stop excluding `collect_eggs`; add `costCents`, `healthDelta`, `intervalDays`, `daysSince` and `choreId` to alert data; escalate severity when `healthPct < 70`.

### SC-07 — Low — still-open — registration idempotency mismatch

**Evidence.** The tool description says "Free and idempotent-safe" (`src/farmbench/tools/registry/species-husbandry.ts:24-25`), but `registerSpeciesDetail` returns `PRECONDITION_FAILED` when `herd.speciesDetail !== undefined` (`src/farmbench/engine/species-husbandry.ts:276-278`); conversely `performSpeciesChore` auto-creates the seam via `herd.speciesDetail ?? { kind }` (`:105`). Seed-1 probe: registration OK; chore execution OK.
**Exact fix.** Make registration idempotent (`alreadyRegistered: true` for a matching kind) or correct the description; decide and document whether chores require registration and return `REGISTER_FIRST` with an enabling hint if so.

### SC-08 — Info — still-open — reachability confirmed; external limits remain

**Evidence.** Guardian-dog/sheep herds are reachable through `buy_livestock` and all six chores execute with correct species gates; seed-1 probes confirmed registration and egg collection. `docs/reference/scripted-year-baseline.json` seed 1 `profitCents: -478835, profitable: false`, seeds 2/3 positive; the `buy_livestock` description still omits `guardian_dog`.
**Exact fix.** Update the `buy_livestock` description; keep profitability calibration as an external program item, not an arbitrary chore constant.

## Verified working (no v3 fix needed)

Tool reachability, schema vocabulary (`herdId`, `choreId`, `speciesId`, `controlId`, `permit`), read-only `get_species_status`, owner-only night domain passes (`runNightDomainPasses`), and deduplicated notice ids are all present and verified.

## v3 findings now closed by applied fixes

None — no applied fix for this persona landed after v3. All eight v3 findings are re-confirmed still-open; the verified-working items above are carried forward from earlier remediation passes.

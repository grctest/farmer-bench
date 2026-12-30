# Stage 3 — Chore execution

**Verdict: Partially functional (source-verified; not runtime-probed).**

## Published chore table (`species-husbandry.ts:182-249`)

| choreId | species | cost (c) | interval (d) | healthDelta | execution effect |
|---|---|---|---|---|---|
| `check_brooder` | poultry | 900 | 7 | +1 | sets `speciesDetail.brooderTempC` to `brooderTargetTempC(daysSinceBirth)` and top-level `herd.brooderTempC`; stamps `lastBrooderCheck*` |
| `manage_litter` | poultry | 1,400 | 14 | +2 | `litterConditionPct = min(100, prev+20)`; `recordCareTask('bedding')` |
| `collect_eggs` | poultry | 700 | 1 | 0 | draws `dozens = min(floor(units/12), floor(layingHead*0.08))`; mints a graded egg lot; clears floor-egg state |
| `hoof_check` | small_ruminant | 1,600 | 60 | +2 | stamps `lastHoofCheck*`; `recordCareTask('foot_trim')` |
| `parasite_check` | small_ruminant | 1,800 | 45 | +3 | stamps `lastParasiteCheck*`; `recordCareTask('deworm')` |
| `walk_guardian_dogs` | working_dog | 800 | 7 | +1 | stamps `lastGuardianWalk*` (+ `predation.guardianWalk*` when the seam exists) |
| `repair_yard` | working_dog | 12,000 | 30 | 0 | rewrites `yardSiting { secured, sheltered, water }`; needs confined housing or a structure |
| `water_yard` | working_dog | 400 | 1 | 0 | `waterReserveL += 40`; sets `yardSiting.water: true`; `recordCareTask('water')` |
| `mortality_pickup` | any | 1,200 | 7 | 0 | **no state effect** — branch is `() => undefined` (`:534`) |

## Gate-by-gate trace

| Gate | Public tool / action | Schema & registration | Handler | Mutation | Observation / rejection | Evidence |
|---|---|---|---|---|---|---|
| Exposed | `perform_species_chore` (`M/A/E`) | `registry/species-husbandry.ts:42-79`; args `herdId`/`herd_id`, `choreId`/`chore`, `operatorId`/`operator_id`; `REQUIRED_TOOL_ARGS` alias group `[['choreId','chore']]` (`registry.ts:582`); provider schema admits all three pairs | `stringArgAny` → `isSpeciesChoreId` → `performSpeciesChore` | engine (`species-husbandry.ts:281-601`) | `OK { herdId, costCents, eggLotId? }` | source-verified |
| Phase lock | phase `'M/A/E'` (`registry/species-husbandry.ts:46`) | `isToolAvailableInPhase` (`registry-types.ts:152`), enforced in dispatcher (`runner/dispatcher.ts:1218-1232`) | n/a | n/a | `PHASE_NOT_ALLOWED`, `enablingTool: 'advance_one_day'` | source-verified |
| Operator | `stockOperatorQualified` (`routine-husbandry.ts:151-169`) | `operatorId` empty/`owner` passes; a worker must be available and carry `routine_husbandry` specialty | `registry/species-husbandry.ts:53-68` | n/a | `OPERATOR_NOT_QUALIFIED` with `enablingTool: 'manage_workforce'` | source-verified |
| Species compatibility | per-chore `profile.species` | `detailKindFor` (`:270-278`) then `kind !== profile.species` (`:296-298`); `mortality_pickup` exempt from the second check | `performSpeciesChore` | n/a | `WRONG_SPECIES` | source-verified |
| Cash | `state.finance.cashCents < profile.costCents` (`:318-320`) | charged to `labor` (debit) / `cash` (credit) through `postLedgerEntry` (`:569-586`) | engine | `finance.cashCents` recomputed from `accountBalanceCents(ledger,'cash')` | `INSUFFICIENT_FUNDS`; no state change on rejections | source-verified |
| Repeat guard | `lastChoreId + year/day/phase` (`:300-308`); plus day-level guard for `mortality_pickup` (`:310-317`); plus day-level `lastEggCollect` guard for `collect_eggs` (`:355-361`) | stored in `speciesDetail.lastChore*` | engine | no repeat charge on refusal | `PRECONDITION_FAILED` | source-verified |
| Field draw | `collect_eggs` | lays out `dozens` and draws `dozens*12` units (`:397-421`) | engine | decrements `productUnits` and `productUnitsByProductId.eggs`; appends inventory lot `EGG-CHORE-<herd>-<year>-<day>` | `INSUFFICIENT_PRODUCTION` (`no accrued egg units to collect`) | source-verified |
| Withdrawal | `collect_eggs` | `checkLivestockSaleAllowed(herd.id, treatments, clock.ticks)` (`:375-387`) | engine | n/a | `WITHDRAWAL_BLOCKED` with `withdrawalTicksRemaining` | source-verified |
| Night effects | `advanceSpeciesChoresNight` | `labor-system.ts:580`; called from owner-only `:658-671` and hired-crew `:1210-1218` | engine | litter decay, brooder expiry, missed notices, egg cold-chain, floor-egg patch | `SPECIES_CHORE_MISSED`, `FLOOR_EGG_DEGRADED`, `EGG_COLD_CHAIN`, `EGG_STALE` | source-verified |

## Checks

- **Species compatibility is enforced correctly for the six listed chores.** `check_brooder`/`manage_litter`/`collect_eggs` require a poultry kind; `hoof_check`/`parasite_check` require `small_ruminant`; `walk_guardian_dogs`/`repair_yard`/`water_yard` require `working_dog`. **Source-verified.**
- **`mortality_pickup` is a paid no-op.** The match arm is `.with('mortality_pickup', () => undefined)` (`species-husbandry.ts:534`). The call still passes the cash check, posts a 1,200 c `labor`/`cash` entry (`:569-586`) and stamps `speciesDetail.lastChore*`. It does not remove a dead animal row, does not write a `dispose` care task (`care.ts:746`), does not stop the disposal-compounding clock, and does not emit a notice. Its profile says `species: 'any'` (`:242`) while `detailKindFor` (`:294-296`) rejects every species outside the three kinds, so `perform_species_chore choreId=mortality_pickup` on a beef/dairy/swine/feedlot herd answers `WRONG_SPECIES`. Because the alert loop treats `mortality_pickup` as compatible with every detail kind (`:748`, `:998`), it is also advertised forever on the first unregistered chore. **SC-01 (High).**
- **Run intervals are advisory at execution.** The only repeat refusal is same-phase (`:300-308`) and, for `mortality_pickup`, same-day (`:310-317`). `lastChoreOrdinal` (`:127-180`) is read only by `speciesChoreAlerts`/`advanceSpeciesChoresNight`. In addition the phase guard compares only the single most recent `lastChoreId`, so performing `check_brooder`, then `collect_eggs` (or any other chore), then `check_brooder` again in the same phase passes the guard. `parasite_check` (+3 health, 1,800 c) can therefore be run three times a day across M/A/E for +9 health, which is cheaper health than the day-capped `vet` care task (15,000 c, +5, `CARE_TASK_SPECS.vet`). **SC-03 (Medium).**
- **Direct-chore capacity is bypassed.** `manage_livestock` wraps every supported direct care action in `chargeDirectChore`, which calls `recordDirectHerdChore` (`registry-livestock.ts:352-376`) and enforces `HERD_CHORE_PHASE_CAP = 8` with `herdChoreOvertimeCostCents` (`herd-work.ts:61-70`, `139-205`). `perform_species_chore` calls none of these, and also bypasses the crew-hour / `workerWithinDailyShiftCap` contract. An agent can therefore run unlimited species chores per phase for the flat fee. **SC-04 (Medium).**
- **`collect_eggs` mints a saleable lot although the tool description says it does not.** The description at `registry/species-husbandry.ts:48` still says "collect_eggs (counting only, no saleable lot)", but the handler adds an `EGG-CHORE-…` lot with `valueCents: dozens * EGG_CENTS_PER_DOZEN`, a settled grade and origin (`species-husbandry.ts:425-452`). It also omits `repair_yard`/`water_yard` from the enumerated chore list in that description. **SC-07 (Low).**
- **`collect_eggs` ledger post omits the inventory entry.** The handler posts only the chore fee (`:569-586`); no `inventory` debit / `livestock_sales` credit is posted for the minted lot (compare `collectLivestock` at `registry-livestock.ts:1810-1821`). See stage 4 and SC-06.
- **Every failure path is non-destructive.** Each rejection returns the original `state` (the tool wrapper passes `state` unchanged and the engine returns no state on `ok:false`); no cash is posted before the guards. **Source-verified.**
- **Phase and alias parity.** `perform_species_chore` is `M/A/E` and the dispatcher enforces the phase; the provider schema is derived from `handlerArgSurfaceFor(name, { strict: true })` (`registry.ts:393-421`) and exposes both spellings of `herdId`, `choreId` and `operatorId`. **Source-verified.**
- **No `skill` shortcut.** `perform_species_chore` ignores an `ignoredArgs: ['skill']` echo, but `stockOperatorQualified` is the only skill authority; no caller value can lift it. **Source-verified.**

## Stage verdict

All six advertised chores route from the dispatcher into a real engine mutation and post one balanced labour/cash entry. The two appended chores `repair_yard`/`water_yard` are real. `mortality_pickup` is a paid no-op and a species-label lie (High), intervals are only advisory and the same-phase guard can be bypassed by interleaving (Medium), and direct-chore capacity is not charged (Medium). The `collect_eggs` handler works on a seeded laying batch but refuses on the canonical opening flock (SC-09).

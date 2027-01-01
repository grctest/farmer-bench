# Findings and fixes

Re-derived from the current source tree on 2026-12-29 for `prompts/scenario-prompts/76-species-chore-steward-farmer.md`.
Evidence class: **source-verified** for every finding. No runtime probe was run; no source, test, catalog, config or `lat.md/` file was modified.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint) · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, material agent friction) · **Low** (localized schema/document/helper drift).

| Id | Severity | Stage | Finding | Evidence |
|---|---|---|---|---|
| SC-01 | High | 3, 5, 6 | `mortality_pickup` is a paid no-op; `species: 'any'` label is false | source-verified |
| SC-02 | High | 4, 5 | Chore-minted contaminated egg lot has no `eggContaminationPct`, so `dispose_contaminated_eggs` refuses it and no surface lists it | source-verified |
| SC-03 | Medium | 3, 7 | Chore intervals are advisory at execution; same-phase guard is bypassable by interleaving | source-verified |
| SC-04 | Medium | 3 | `perform_species_chore` bypasses the direct-chore phase cap and crew-hour capacity | source-verified |
| SC-05 | Medium | 6 | Guardian-dog walk has two hidden prerequisites and one misleading `GUARDIAN_WALK_STALE` code; success returns no efficacy | source-verified |
| SC-06 | Medium | 4, 7 | Chore-minted egg lot is added to inventory without the `inventory`/`livestock_sales` ledger posting | source-verified |
| SC-09 | Medium | 1, 3, 7 | Opening layer herd has no poultry batch, so `collect_eggs` is refused on the canonical opening state while free `collect` still works | source-verified |
| SC-07 | Low | 3 | `perform_species_chore` description says `collect_eggs` mints "no saleable lot" and omits `repair_yard`/`water_yard` | source-verified |
| SC-08 | Low | 4, 5 | Warm-storage egg haircut is unreachable because newly minted egg lots never carry `holdingTempC` | source-verified |
| SC-10 | Low | 1, 5 | `get_species_status.due` is a count with no chore list; `speciesChoreView.chores` truncates at 8 without ordering | source-verified |
| SC-11 | Low | 1 | `lat.md` published chore price list omits `mortality_pickup` | source-verified |
| SC-12 | Low | 3, 4 | Chores other than `walk_guardian_dogs` run on a 0-head herd; `hoof_check`'s care stamp has no welfare reader and its `CARE_TASK_SPECS.healthDelta` is discarded | source-verified |
| SC-13 | Low | 1 | Species-chore tools carry no `livestock` domain prerequisite and appear on crop-only farms | source-verified |

---

## SC-01 — `mortality_pickup` is a paid no-op (High)

**Where.** `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` (lines 239-247), `#performSpeciesChore` (line 534, branch `.with('mortality_pickup', () => undefined)`), `#speciesChoreAlerts` (line 748), `#advanceSpeciesChoresNight` (line 998), `src/farmbench/engine/state/herd-state.ts#SpeciesDetailState`.

**What.** The chore is published at 1,200 c every 7 days with `species: 'any'`. The handler passes the cash check, posts `labor`/`cash` for 1,200 c (lines 569-586) and stamps `speciesDetail.lastChore*`, but performs no other mutation: no dead-head removal, no death-movement retirement, no `dispose` care record (`care.ts#recordDisposalCareTask`), no notice, no clearing of the `deadStockDisposalGate` (`predation.ts:839-870`) or disposal-compounding clock. In addition, `detailKindFor` (line 270-278) restricts the call to poultry/small-ruminant/working-dog, contradicting the `'any'` label, while the alert loop treats it as compatible with every detail kind so it is always advertised as due.

**Fix.**
1. Either implement the branch: when the herd has undisposed `death` movements (`(herd.movements ?? []).filter(m => m.kind === 'death')`), remove them and call `recordDisposalCareTask(state, herdId, clock)`; return `PRECONDITION_FAILED { reason: 'no undisposed mortalities' }` when there is nothing to pick up and no cash is charged. Or, if disposal is intentionally owned by `manage_predation action=dispose`, delete `mortality_pickup` from `SPECIES_CHORES` and from the alert loop, and restore a single owner for the disposal clock.
2. If kept, either remove the `'any'` claim or widen `detailKindFor` for this chore (the `kind !== profile.species` exemption at line 296 should allow any herd that has a species detail, or derive a species list).
3. Adjust the `speciesChoreAlerts` compatibility test so `mortality_pickup` only surfaces when there is actual dead stock, not on arbitrary herds.

**Positive regression.** Seed the canonical opening state; push a `death` movement; `perform_species_chore { herdId: 'H-001', choreId: 'mortality_pickup' }` returns `OK`, cash falls by exactly the published fee, `death` movements reach zero and `deadStockDisposalGate(state, clock).overdue` is false / `unpaired` deaths clear.

**Negative regression.** With no death movement on the herd, `mortality_pickup` returns `PRECONDITION_FAILED` and `state.finance.cashCents` and `state.ledger.postings.length` are unchanged. A second same-day pickup returns `PRECONDITION_FAILED` with no cash movement.

---

## SC-02 — Contaminated chore egg lot has no lawful cure (High)

**Where.** `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (collect_eggs lot, lines 425-452); the same gap in `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` (lines 2004-2029). Consumer: `src/farmbench/engine/food-safety.ts#eggLotContaminationShare` (lines 587-604), `#contaminatedEggLots` (911-919), `#disposeContaminatedEggs` (846-905). Reference implementation: `src/farmbench/engine/automation-effects.ts` (lines 310-320).

**What.** When `herd.floorEggContaminationPct > 0`, the chore mints the lot with `grade: 'contaminated'`, `quarantined: true`, `hazardAssay: 'contaminated'`, but it never writes the numeric `eggContaminationPct` (top-level or under `storageQuality`) that `eggLotContaminationShare` reads. Consequences:
- `eggLotContaminationShare(lot) === 0`, so `contaminatedEggLots` never lists the lot and `get_species_status.contaminatedEggLots` stays empty;
- `dispose_contaminated_eggs` answers `LOT_NOT_CONTAMINATED`, so the only published cure is dead;
- the sale outlet still blocks the lot through the quarantine/unsound-grade branch of `lotGradeHoldQuarantineBlock` (`food-safety.ts:625-655`), but its `enablingTool` is `sample_lot`, which is not an egg disposal path, so the agent is left with a stranded, unsellable, undisposable lot;
- `refusedLotNavHaircutCents` (`scoring.ts:799-823`) zeroes the lot in NAV, so the stranded lot also silently disappears from NAV.

**Fix.** In both mint sites, when `floorContaminationPct > 0`, set `eggContaminationPct: floorContaminationPct / 100` on the lot and `storageQuality.eggContaminationPct: floorContaminationPct / 100`, mirroring `automation-effects.ts#applyAutomationEffect`. Also make the `lotGradeHoldQuarantineBlock` egg-contamination branch the precedence for `enablingTool: 'dispose_contaminated_eggs'`.

**Positive regression.** Set `H-001.floorEggContaminationPct = 10`, accrue egg units, call `perform_species_chore choreId=collect_eggs`; assert the minted lot satisfies `eggLotContaminationShare(lot) > 0`, `contaminatedEggLots(state)` contains its id, and `dispose_contaminated_eggs { lotId }` returns `OK`, removes the lot and posts the once-keyed loss.

**Negative regression.** With `floorEggContaminationPct = 0`, the same collect produces a clean lot whose `eggContaminationPct` is absent/0, `dispose_contaminated_eggs` answers `LOT_NOT_CONTAMINATED`, and a sale is allowed.

---

## SC-03 — Chore intervals are advisory at execution (Medium)

**Where.** `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (repeat guard lines 300-320) and `#lastChoreOrdinal` (lines 127-180).

**What.** The only execution-time repeat refusal is "same `lastChoreId` in the same `year/day/phase`" (plus a day guard for `mortality_pickup`). The published `intervalDays` is only read by `speciesChoreAlerts` and `advanceSpeciesChoresNight`. Further, the guard compares only the single most recent `lastChoreId`, so alternating two chores within one phase bypasses it (`check_brooder` → `collect_eggs` → `check_brooder` all pass). `parasite_check` (+3 health, 1,800 c) can therefore run three times per day (M/A/E) for +9 health, cheaper per point than the day-capped `vet` care task (15,000 c, +5).

**Fix.** Before applying the chore, compute `last = lastChoreOrdinal(detail, choreId)`; if `last !== undefined && clockOrdinal - last < profile.intervalDays`, return `PRECONDITION_FAILED` with `data { choreId, dueDay: last + intervalDays, daysRemaining }`. Store a per-chore phase stamp (e.g. `lastChorePhaseByChore`) rather than a single `lastChoreId` if interleaving must not bypass the same-phase guard. For `collect_eggs`, keep the existing day guard (its interval is 1).

**Positive regression.** With `parasite_check` stamped on day D, a call on day D+10 returns `PRECONDITION_FAILED`, no cash posting and no health change; a call on day D+45 succeeds.

**Negative regression.** `check_brooder` once, `collect_eggs` once, then `check_brooder` again in the same phase must be refused (phase guard per chore), and three same-phase `parasite_check` calls must not stack +3 health each.

---

## SC-04 — Direct-chore capacity bypass (Medium)

**Where.** `src/farmbench/tools/registry/species-husbandry.ts` (`perform_species_chore` handler, lines 51-79) vs `src/farmbench/tools/livestock/registry-livestock.ts#chargeDirectChore` (lines 352-376) and `src/farmbench/engine/herd-work.ts#recordDirectHerdChore` (lines 139-205).

**What.** `manage_livestock` charges each supported direct care action through `recordDirectHerdChore`, which counts against `HERD_CHORE_PHASE_CAP = 8` and posts `herdChoreOvertimeCostCents` (two hours at loaded wage) beyond the cap, and uses `workerWithinDailyShiftCap`. `perform_species_chore` calls none of these: it checks only `stockOperatorQualified` and the flat fee, so an agent can run unlimited species chores per phase regardless of crew hours or workload.

**Fix.** In the `perform_species_chore` handler, after a successful `performSpeciesChore`, call `recordDirectHerdChore(result.state, herdId)` and surface `choreCount`, `chorePhaseCap`, `overtimeCents` in the result (and roll the state from the returned usage). Gate `operatorId` with `workerWithinDailyShiftCap` against the chore's published hours, mirroring `manage_livestock`.

**Positive regression.** With a worker-bound chore and a shift already at the 1.5 h cap, `perform_species_chore` is refused before cash moves. Over nine chores on one herd in one phase, the ninth posts the published overtime amount once.

**Negative regression.** The first species chore in a phase does not post overtime; a repeat within the same phase/interval does not create a second overtime charge.

---

## SC-05 — Guardian-dog walk prerequisites and misleading refusal (Medium)

**Where.** `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (walk branch lines 468-491), `#guardianWalkReduction` (lines 605-642); `src/farmbench/engine/predation.ts#assignGuardian` (lines 301-345).

**What.** Three source facts break an apparently successful "buy → walk → assign" path:
1. `walk_guardian_dogs` writes the `predation.guardianWalk*` stamp only when the dog herd already has `herd.predation` (lines 473-491). The *dog's own* herd must first be opted in with `manage_predation action=register`; the protected herd's registration is not enough. Otherwise `guardianWalkReduction` reads `herd.predation === undefined` and returns 0.
2. `guardianWalkReduction` returns 0 unless `yardSiting.secured`, `yardSiting.sheltered`, `yardSiting.water`, a `contents` water care stamp within `GUARDIAN_WATER_FRESH_DAYS = 2`, and a positive reserve hold. A freshly bought confined dog has the flags but no care stamp, so walking alone yields 0.
3. `assignGuardian` collapses all zero-reduction causes into `GUARDIAN_WALK_STALE` (lines 326-328), and a successful `walk_guardian_dogs` returns `OK` with no efficacy readout.

**Fix.** (a) In `performSpeciesChore`, create the predation seam on the dog herd if absent (or document and publish the `manage_predation action=register` prerequisite in the chore result and alert). (b) Split `assignGuardian`'s refusals: `GUARDIAN_NOT_REGISTERED`, `GUARDIAN_WATER_STALE`, `GUARDIAN_YARD_UNSAFE`, `GUARDIAN_WALK_STALE`, each returning its `enablingTool`. (c) Return `{ deterrencePct: guardianWalkReduction(updated, clock) }` from the walk chore and from the alert's `yard_siting` row.

**Positive regression.** On a fresh guardian-dog herd with a live reserve, `perform_species_chore choreId=walk_guardian_dogs` returns `OK` and a positive `deterrencePct`; `manage_predation action=assign_guardian` succeeds against a registered protected herd.

**Negative regression.** A dog herd with a fresh walk but a stale water stamp returns `GUARDIAN_WATER_STALE` with `enablingTool: 'perform_species_chore choreId=water_yard'`, and the risk view reports `guardianWalkEfficacyPct: 0` rather than silently accepting the walk.

---

## SC-06 — Chore egg lot has no balanced inventory/revenue posting (Medium)

**Where.** `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (lines 425-452 mint, 569-586 fee posting) vs `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` (lines 1810-1821) and `src/farmbench/engine/livestock-value.ts#livestockSaleBookValueEntries` (lines 369-435).

**What.** The generic `collect` path posts `inventory` debit / `livestock_sales` credit for the lot value. `performSpeciesChore` appends the lot to inventory without that posting. When the lot is later sold, the shared sale settlement credits `inventory` by the lot book value and credits `livestock_sales` only by the margin. Result: the ledger `inventory` account goes negative by the lot value and `livestock_sales` under-reports revenue; NAV (from `state.inventory`) still counts the lot. No cash is minted, but the ledger/income statement is inconsistent across the season.

**Fix.** Before returning the successful state from `performSpeciesChore`, when `inventory !== state.inventory` (a new egg lot was minted), post a balanced entry `[inventory debit valueCents, livestock_sales credit valueCents]` through `postLedgerEntry`, and merge `ledger` and `finance.cashCents` from the result (cash unchanged).

**Positive regression.** Collect a 4-dozen egg lot; assert `accountBalanceCents(ledger,'inventory')` increased by exactly `dozens * EGG_CENTS_PER_DOZEN`, `livestock_sales` increased by the same, and cash fell by only the chore fee. Selling the lot leaves the inventory account at its prior balance and recognizes full revenue.

**Negative regression.** A refused `collect_eggs` (no units, withdrawal) posts no inventory or revenue entry.

---

## SC-09 — Opening layer flock cannot use `collect_eggs` (Medium)

**Where.** `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` lines 362-369; `src/farmbench/engine/poultry.ts#layerProductionFactor` lines 722-750; `src/farmbench/engine/scenario.ts` lines 205-219; `src/farmbench/engine/livestock-tick-helpers.ts` lines 562-573.

**What.** The canonical opening herd `H-001` is a 60-head layer with no `poultryCycle`. `layerProductionFactor` filters `herd.poultryCycle?.batches ?? []`, so `layingHead` is 0 and `collect_eggs` returns `PRECONDITION_FAILED { reason: 'no active laying batch' }`. The same herd still accrues `productUnits` through the fallback `productUnitsPerHead` path and `manage_livestock action=collect` collects those eggs. The recovery (`manage_poultry action=register`) seeds a back-dated laying batch (`poultry.ts#registerPoultryCycle`), but nothing in `register_species_detail` or the chore tells the agent this.

**Fix.** In `collect_eggs`, treat an unregistered layer herd with accrued `productUnits` and live head as laying (`layingHead = head` when `poultryCycle === undefined`), or make `registerSpeciesDetail` call `registerPoultryCycle` for a mature layer flock so one seam registration removes the hidden second step. Add the missing `enablingTool` (`manage_poultry action=register`) to the refusal `data`.

**Positive regression.** On the canonical opening state, `perform_species_chore { herdId: 'H-001', choreId: 'collect_eggs' }` after one day of production succeeds and mints a 3–4 dozen lot (or, if the batch is required, refuses with `enablingTool: 'manage_poultry action=register'` and succeeds after that call).

**Negative regression.** A layer herd with zero `productUnits` still returns `INSUFFICIENT_PRODUCTION`; a non-layer herd still returns `WRONG_SPECIES`.

---

## SC-07 — `collect_eggs` description drift (Low)

**Where.** `src/farmbench/tools/registry/species-husbandry.ts` line 48.

**What.** Description says "collect_eggs (counting only, no saleable lot)" while the handler mints a graded, origin-stamped, saleable lot. The same description omits the `repair_yard` and `water_yard` chores that exist in `SPECIES_CHORES`.

**Fix.** Re-write the description to enumerate all `Object.keys(SPECIES_CHORES)` and describe the minted graded lot, the withdrawal block and the per-day guard.

**Positive regression.** A schema-description contract test asserts every `SPECIES_CHORES` key appears in the `perform_species_chore` description and that the collect wording matches the mint behaviour.

**Negative regression.** No runtime behaviour changes; a test fails if a new chore is added without updating the description.

---

## SC-08 — Warm-storage egg haircut is unreachable for minted lots (Low)

**Where.** `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` lines 1014-1050; mint sites `#performSpeciesChore` lines 444-449 and `registry-livestock.ts#collectLivestock` lines 2025-2028.

**What.** `warm = (storageQuality.holdingTempC ?? EGG_SAFE_STORAGE_TEMP_C) > 7`; no mint site writes `holdingTempC`, so the 7-day `B` and 14-day `C` warm branches are dead for all shell-egg lots; only the 21-day stale path can fire.

**Fix.** Either stamp `holdingTempC` from the coop/ambient state (or the yard/coop structure) when a lot is minted, or remove the warm branch and the `EGG_WARM_*` constants from the published contract and docs so the readout matches behaviour.

**Positive regression.** A lot minted with `holdingTempC: 20` steps `A → B` at day 7 and `B → C` at day 14 with the expected `EGG_COLD_CHAIN` notice. A lot with `holdingTempC: 4` stays `A` until day 21.

**Negative regression.** A lot with `holdingTempC: 4` on day 7 is untouched; a lot with no minted temperature does not silently take the warm path.

---

## SC-10 — Status/projection gaps for due chores (Low)

**Where.** `src/farmbench/tools/registry/species-husbandry.ts` lines 90-108; `src/farmbench/engine/species-husbandry.ts` lines 784-808.

**What.** `get_species_status.due` is a count (that also includes pen-cleaning/neglect rows), hides unregistered herds from `herds`, and carries no per-chore breakdown. `speciesChoreView.chores` slices to 8 with no severity/due ordering. With a mixed farm the dedicated view can drop due chores, although the raw `alerts` array still carries them.

**Fix.** Return `due: speciesChoreProjection(state)` (or the full filtered alert list) from `get_species_status`, include unregistered herds with `registered: false`, and sort `speciesChoreProjection` by `dueDay` then severity before slicing, publishing `truncated` when over the cap.

**Positive regression.** With two poultry, one sheep and one dog herd, `get_species_status` lists every due chore id, and `speciesChoreView.chores` returns the earliest-due rows first and flags truncation.

**Negative regression.** A no-livestock farm returns an empty `herds` list and `due: []` (or 0) without throwing.

---

## SC-11 — `lat.md` price list omits `mortality_pickup` (Low)

**Where.** `lat.md/livestock-systems.md#Species-specific husbandry` (the paragraph listing six chores) vs `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` (nine keys).

**What.** The design doc publishes six chores (brooder, litter, eggs, hoof, parasite, walk) and describes `repair_yard`/`water_yard` in the next subsection, but never mentions `mortality_pickup`.

**Fix.** Add `mortality_pickup` (species, cost, interval, health delta) to the published price list and note its actual semantics once SC-01 lands.

**Positive regression.** A doc-parity test iterates `Object.keys(SPECIES_CHORES)` and asserts each name appears in `lat.md/livestock-systems.md`.

**Negative regression.** A new chore added to the engine without a doc entry fails the parity test.

---

## SC-12 — Zero-head chores and dead care-spec delta (Low)

**Where.** `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` lines 281-601 (only `walk_guardian_dogs` checks `herd.head > 0`); `src/farmbench/engine/care.ts#recordCareTask` lines 576-604.

**What.** `check_brooder`, `manage_litter`, `hoof_check`, `parasite_check`, `repair_yard` and `water_yard` run and charge on a 0-head herd. `recordCareTask('foot_trim')` records a recentTasks row but no dated stamp, so `careStatus`/welfare never observes the hoof check; the `foot_trim.healthDelta` in `CARE_TASK_SPECS` is overwritten by the profile delta in `performSpeciesChore`'s final object.

**Fix.** Add a `head <= 0` guard for every chore except `water_yard`/`repair_yard` where a yard still exists; add a dated `lastFootTrim*` (or reuse `lastVet*` for `foot_trim`) and surface it in `careStatus`/welfare; either remove the redundant `CARE_TASK_SPECS.foot_trim.healthDelta` interaction or document that species chores override it.

**Positive regression.** A 0-head layer herd refuses `check_brooder`/`manage_litter` with `PRECONDITION_FAILED` and no cash movement; `hoof_check` updates a dated care field read by `careStatus`.

**Negative regression.** A live herd's `hoof_check` keeps the existing +2 health and care ledger record.

---

## SC-13 — Species-chore tools are not livestock-domain gated (Low)

**Where.** `src/farmbench/tools/registry/species-husbandry.ts` (no `prerequisite`/`available`), `src/farmbench/tools/registry.ts#LIVESTOCK_ONLY_TOOLS` lines 1079-1089 (species tools not listed).

**What.** `register_species_detail`, `perform_species_chore`, `get_species_status` and `dispose_contaminated_eggs` are provider-visible on a crop-only farm, where they can only fail with `UNKNOWN_HERD`/`WRONG_SPECIES`. This is cosmetic friction rather than a functional break.

**Fix.** Add `prerequisite: 'livestock'` to the four entries (or add them to `LIVESTOCK_ONLY_TOOLS`) while keeping the live-inventory path for `dispose_contaminated_eggs` reachable after the last herd is sold (similar to the `sell_product` precedent).

**Positive regression.** On a livestock-free run the four tools are absent from `availableToolsForState`; once a herd exists they appear.

**Negative regression.** A livestock run keeps all four tools available and dispatchable.

---

## Cross-cutting note

No Critical finding was identified in source: there is no money mint (every chore posts a balanced fee, NAV is haircut by the shared food-safety gate, and quantities are integer), no harness crash path, and no state corruption. The two High findings (SC-01, SC-02) are dead advertised capabilities: one paid no-op and one unreachable cure.

---

## Implementation status (2026-12-31)

Every open finding SC-01..SC-13 is implemented and verified. New regression suite:
`tests/unit/agent-readiness-v6-species-chore-steward-farmer.test.ts` (25 tests, 104 assertions).

| Id | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| SC-01 | High | Implemented and verified | `engine/species-husbandry.ts#performSpeciesChore` (mortality precondition, any-species, dispose care task + dead-row retirement), `#speciesChoreAlerts` (mortality only when carcasses wait), `tools/registry/species-husbandry.ts` description | `SC-01 mortality_pickup` positive/negative/alert/any-species tests (4) |
| SC-02 | High | Implemented and verified | Confirmed in source: `engine/species-husbandry.ts#performSpeciesChore`, `tools/livestock/registry-livestock.ts#collectLivestock` stamp `eggContaminationPct`; `engine/food-safety.ts#lotGradeHoldQuarantineBlock` names `dispose_contaminated_eggs` | `SC-02 contaminated egg lot cure` positive/negative tests (2) |
| SC-03 | Medium | Implemented and verified | `engine/species-husbandry.ts#lastChoreOrdinal`, `#performSpeciesChore` (interval guard with `dueDay`/`daysRemaining`, per-chore phase guard), `state/herd-state.ts#SpeciesDetailState.choreStamps`, `state/invariants-extra.ts` validation | `SC-03 interval and per-chore phase enforcement` positive/negative tests (2) |
| SC-04 | Medium | Implemented and verified | Confirmed in source: `tools/registry/species-husbandry.ts` calls `recordDirectHerdChore` and publishes `choreCount`/`chorePhaseCap`/`overtimeCents`; `engine/species-husbandry.ts` phase crew-hour gate | `SC-04 direct-chore capacity` positive/negative tests (2) |
| SC-05 | Medium | Implemented and verified | `engine/species-husbandry.ts#guardianWalkRefusal`, `#guardianRefusalEnablingTool`; `engine/predation.ts#assignGuardian` splits `GUARDIAN_NOT_REGISTERED`/`GUARDIAN_YARD_UNSAFE`/`GUARDIAN_WATER_STALE`/`GUARDIAN_WALK_STALE` with enabling tools; walk result and `yard_siting` alert publish `deterrencePct`; `tools/registry/predation.ts` forwards data; `tools/tool-codes.ts` registers codes | `SC-05 guardian-walk prerequisites and refusals` positive/negative tests (2) |
| SC-06 | Medium | Implemented and verified | Confirmed in source: `engine/species-husbandry.ts#performSpeciesChore` posts balanced `inventory`/`livestock_sales` entry for minted egg lots | `SC-06 egg-lot inventory ledger parity` test |
| SC-07 | Low | Implemented and verified | `tools/registry/species-husbandry.ts` description names all nine chores, the minted graded lot and interval enforcement | `SC-07 chore description parity` test |
| SC-08 | Low | Implemented and verified | `engine/species-husbandry.ts#FLOOR_EGG_COOP_TEMP_C` exported and stamped on chore-minted lots; `tools/livestock/registry-livestock.ts#collect` stamps the same `holdingTempC` on manual lots; hidden check in `advanceSpeciesChoresNight` warm branch now reachable | `SC-08 warm-storage egg haircut` positive/negative tests (2) |
| SC-09 | Medium | Implemented and verified | Confirmed in source: `engine/species-husbandry.ts#performSpeciesChore` uses the legacy layer-head fallback for unregistered `layer` flocks | `SC-09 opening layer flock collect_eggs` positive/negative tests (2) |
| SC-10 | Low | Implemented and verified | `tools/registry/species-husbandry.ts#get_species_status` (all herds with `registered`, `due` chore rows, `dueCount`), `engine/species-husbandry.ts#speciesChoreProjection` (sorted by dueDay then severity), `#speciesChoreProjectionTruncated`, `engine/observe-views.ts` `speciesChoreView.truncated`, `engine/observe.ts` type | `SC-10 status and projection coverage` tests (3) |
| SC-11 | Low | Implemented and verified | `lat.md/livestock-systems.md` price list now lists all nine chore ids (incl. `mortality_pickup`, `repair_yard`, `water_yard`) and semantics | `SC-11 lat.md price-list parity` test |
| SC-12 | Low | Implemented and verified | `engine/species-husbandry.ts#performSpeciesChore` zero-head guard (yard chores and mortality exempt); `state/herd-care-state.ts` `lastFootTrim*`; `engine/care.ts#daysSinceFootTrim`, `#careStatus.lastFootTrimDays`, `#recordCareTask` foot_trim stamp; `state/invariants-community.ts` validation | `SC-12 zero-head chores and foot-trim care` positive/negative tests (2) |
| SC-13 | Low | Implemented and verified | `tools/registry.ts` `LIVESTOCK_ONLY_TOOLS` adds `dispose_contaminated_eggs` with a contaminated-lot reachability exception; the other three tools were already listed | `SC-13 livestock domain gating` test |

### Intentional behaviour changes

- `mortality_pickup` now refuses with `PRECONDITION_FAILED { reason: 'no undisposed mortalities' }` when nothing waits and no longer appears on herds without dead stock; it is allowed on any herd species, not only poultry/small-ruminant/working-dog.
- Every species chore's published `intervalDays` is now enforced at execution (`PRECONDITION_FAILED` with `dueDay`/`daysRemaining`); `mortality_pickup` stays demand-driven and is exempt.
- `assign_guardian` refusal codes are now specific (`GUARDIAN_NOT_REGISTERED`, `GUARDIAN_YARD_UNSAFE`, `GUARDIAN_WATER_STALE`) instead of collapsing to `NOT_FOUND`/`GUARDIAN_WALK_STALE`; each publishes its `enablingTool`.
- `walk_guardian_dogs` now returns `deterrencePct`, and the `yard_siting` alert includes the current deterrence.
- `get_species_status.due` is now a structured chore-row array (plus `dueCount`), and `herds` includes unregistered herds with `registered: false`.
- Egg lots minted by `collect_eggs` and manual `collect` carry `storageQuality.holdingTempC` at the nominal coop temperature (`20` C), so the documented warm-storage 7/14-day haircut is reachable.
- Zero-head herds refuse brooder/litter/hoof/parasite chores; `hoof_check` now writes a dated `lastFootTrim` field visible through `careStatus.lastFootTrimDays`.

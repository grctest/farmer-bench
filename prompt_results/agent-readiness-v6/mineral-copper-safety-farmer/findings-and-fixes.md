# Findings and fixes

Re-derived on **2026-12-29** from the current tree for `prompts/scenario-prompts/75-mineral-copper-safety-farmer.md`.

All findings are `source-verified`. No fixed-seed dispatcher probe was run. The only execution performed was a read-only schema/validator call (`validateToolArgs`) against the built registry.

## Critical

None found in the audited scope.

## High

### F-01 — Read-only `assess_copper_risk` cannot accept the quantity it requires

**Where:** `src/farmbench/tools/registry/w3-read-tools.ts#assessCopperRiskTool` (order 2.02, `readOnly: true`), `src/farmbench/tools/registry.ts#readToolArgKeys` / `#fallbackInputSchema`, handler `assessCopperRiskTool.invoke`.

**What happens:** The handler requires `herdId`, `productId` and a positive numeric `quantityKg` (`numberArg(input, 'quantityKg', Number.NaN)`; a missing/zero value returns `VALIDATION_ERROR`). The tool has no hand-written `inputSchema`, so the generated read schema is narrowed by `readToolArgKeys`, which keeps only `READ_ARG_ALLOWLIST` keys and id-like keys. `quantityKg` is neither, so it is dropped. The provider-visible schema therefore has no quantity field, and `validateToolArgs` rejects a caller that supplies one with `must NOT have additional properties`.

**Impact:** The advertised read-only copper diagnostic cannot be used through the public dispatcher. Both observation alert paths (`observe.ts#copperRiskAlerts` and the `mineral:copper:<herd>` alert in `observe-alerts.ts`) name `assess_copper_risk` as the `enablingTool` and `requires` value, so a correct agent is sent to a dead end. The `manage_livestock action=assess_copper_risk` alias still works (it reads `quantityKg` from the mutation schema and defaults to 1), so the capability is not completely gone, but the primary advertised path fails.

**Fix:** Give `assessCopperRiskTool` an explicit `inputSchema` declaring `herdId`/`herd_id`, `productId`/`product_id` and `quantityKg` (`number`, exclusive minimum 0), and mark `quantityKg` required (or accept `inventoryLotId` and derive a default quantity). Do not rely on read-tool allow-list inference for a quantity argument. The mutation path already admits `quantity_kg`.

**Regression scenarios**
- Positive: `validateToolArgs(assess_copper_risk, { herdId, productId: 'mineral-mix', quantityKg: 10 })` returns `ok: true`, and the tool returns `assessment.poisoned === true` for a sheep while the state is unchanged (`dryRun`).
- Negative: a call with no quantity still returns `VALIDATION_ERROR` (it must never silently default to a dose), and a non-sheep herd returns `poisoned: false`.

## Medium

### F-02 — MN-01 residual: 100-head copper attribution cap is not state-backed and varies by detail tier

**Where:** `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning` (line 781), `#copperAttributionDisclosure` (755), `#COPPER_DOSING_PER_HEAD_CAP` (105); `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` (1743); `src/farmbench/tools/livestock/registry-livestock-followups.ts#mineralsFollowup` (692).

**What happens:**
- With individuals (the default `individual` detail), `applyCopperPoisoning` stamps only the first `min(sorted.length, 100)` animals (id-sorted) and appends **no** `herd.treatments` record. The sale gate then reports `COHORT_MIXED_WITHDRAWAL` whenever `head > 100`, so the uncapped animals can be explicitly selected and sold during the 28-day withdrawal.
- Without individuals (`herd` detail), the same dose appends a group `TreatmentRecord` for the herd id, so `saleGateForHerd` returns `WITHDRAWAL_BLOCKED` for the whole flock. The same dose therefore has a different sale outcome depending on detail tier.
- `copperAttributionDisclosure` computes `{capHead, affectedHead, flockHead, groupWithdrawalDays}` but no state records that group withdrawal, and `mineralsFollowup` does not include `attributionCapped`, `attributionCapHead` or `attributionDisclosure` in its response even though the sale gate/observation publish `attributionCapped`/`attributionCapHead`.
- `head` is reduced by `assessment.deathsHead` (computed on the full flock) while `deadCount = min(markCount, deaths)`. When `deathsHead > markCount` (e.g. a very large flock at high severity), `herd.head` is reduced by more than the number of individuals actually marked dead, so `head` and the individual table diverge.

**Fix:**
1. In `applyCopperPoisoning`, clamp deaths on the individual branch to the marked set and reconcile `remainingHead` with the individuals actually marked dead (or stamp all active animals with the withdrawal and death).
2. Persist the group withdrawal for uncapped animals (append a `TreatmentRecord` with no `animalIds` or stamp every active animal with `withdrawalUntilYearIndex/Day`) so the documented group withdrawal is state-backed.
3. Return `attributionCapped`, `attributionCapHead` and `attributionDisclosure` from `mineralsFollowup`.
4. Add an invariant that, when `herd.individuals` exists, active+dead head reconciles with `herd.head` and that withdrawal stamps on the uncapped balance exist when `copperAttributionCapped` is true.

**Regression scenarios**
- Positive: a >100-head sheep flock dosed from `mineral-mix` returns `WITHDRAWAL_BLOCKED` for the whole flock for 28 days, includes the attribution disclosure in the response, and `herd.head` equals the active+dead individual count.
- Negative: a <=100-head flock behaves exactly as before (no cap flags), and after the clock expires the same sale succeeds.

### F-03 — Per-head copper withdrawal is invisible to herd-level withdrawal readouts

**Where:** `src/farmbench/engine/food-safety.ts#herdWithdrawalActive` (59); `src/farmbench/engine/observe-alerts.ts#herdWithdrawalTicks` (3224); `src/farmbench/tools/registry/foundation.ts#herdStatus` (`checkLivestockSaleAllowed`); `src/farmbench/tools/registry/w3-read-tools.ts` `get_food_safety_status`.

**What happens:** These readouts inspect only `herd.treatments`. The individual-detail copper branch writes per-animal `withdrawalUntilYearIndex/Day` and no treatment record. After the default-detail copper dose:
- `get_herd_status` reports `withdrawal.active: false`, `ticksRemaining: 0`;
- `get_food_safety_status` reports `withdrawal.active: false`;
- `herdWithdrawalTicks` (and therefore the observation `withdrawal.ticksRemaining`) returns 0;
- but `saleGateForHerd` (called by `get_observation` mineral copper and by the sale gate) blocks with `WITHDRAWAL_ACTIVE`/`COHORT_MIXED_WITHDRAWAL`.

**Fix:** Add a single herd-withdrawal read authority that includes active individual stamps (for example `herdWithdrawalStatus(herd, currentTick, animalIds?)` delegating to `saleGateForHerd`), and use it in `herdStatus`, `get_food_safety_status`, `herdWithdrawalActive`, `herdWithdrawalTicks`. For `lotWithdrawalProbe`/`lotConsumptionBlock`, include active per-head stamps for lineage herds (or rely on `livestockSaleGate`).

**Regression scenarios**
- Positive: after an individual-detail copper dose, `get_herd_status.withdrawal.active === true` with the correct tick countdown, matching `get_observation.mineral.copper.withdrawal`.
- Negative: an untreated flock reports inactive; after expiry both readouts and the gate agree.

### F-04 — Nightly copper dose re-poisons from standing mineral inventory without consuming it or billing

**Where:** `src/farmbench/engine/livestock-nutrition.ts#applyNightlyCopperDose` (926), `#applyCopperPoisoning` (781); `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (1967).

**What happens:** `applyNightlyCopperDose` uses `herd.minerals?.inventoryKg` as the `quantityKg` and dedupes only per `(feedLotId, yearIndex, day)` via `copperDoseStamps`. `applyCopperPoisoning` never debits `herd.minerals.inventoryKg`. Each subsequent Night the stamp key changes, the same standing inventory is re-converted into `doseMgPerHead`, and health/deaths are re-applied; no ledger entry is posted on this path (the comment claims the minerals handler already billed the visit, but the tick path may be the only dosing event).

**Fix:** Debit the actual dose from `herd.minerals.inventoryKg` when the Night dose applies (or size the dose from the nightly `MINERAL_KG_PER_HEAD_DAY` intake), and post the vet cost once per stamp key via `postLedgerEntry` so the tick path has the same accounting as the handler.

**Regression scenarios**
- Positive: a single feed-lot exposure with 50 kg mineral inventory settles one dose, reduces the mineral inventory by the dosed amount, and posts the vet bill once.
- Negative: re-running the same Night does not settle a second dose; after inventory is exhausted no further dose is applied.

### F-05 — Duplicate copper treatment IDs on same-tick dosing

**Where:** `src/farmbench/engine/livestock-health.ts#recordTreatment` (154); `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning` (no-individual branch); `src/farmbench/engine/state/invariants-livestock.ts` (no duplicate-treatment check).

**What happens:** The copper group treatment id is `TRT-<herdId>-<startedTick>-copper-<quantityKg>kg`. Two `manage_livestock action=minerals` calls for the same herd in the same tick with the same quantity produce the same id, append two identical `treatments` rows and re-book the vet bill and deaths. No invariant rejects duplicate treatment ids.

**Fix:** Add a unique sequence or idempotency key to the suffix for copper treatments (e.g. include the existing treatment count or `copperDoseStampKey`), or dedupe by id in `recordTreatment`; add an invariant that treatment ids are unique per herd.

**Regression scenarios**
- Positive: two same-tick copper doses produce two distinct treatment ids.
- Negative: an invariant rejects a state with duplicate treatment ids.

### F-06 — Per-head copper withdrawal is one day longer than the treatment clock

**Where:** `src/farmbench/engine/livestock-nutrition.ts#copperWithdrawalUntilDay` (702); `src/farmbench/engine/livestock-cohorts.ts#checkAnimalSaleAllowed` (752).

**What happens:** `copperWithdrawalUntilDay` returns `day = ordinal + 1` where `ordinal = yearIndex*365 + (day-1) + withdrawalDays`. `checkAnimalSaleAllowed` compares `yearIndex*1460 + day*4`. Dosing on day 1 with 28 days yields `day = 29`, so `untilTick = 116`, while the group treatment path (`startedTick 0 + 112`) expires at tick 112 — one day earlier. The per-head path therefore over-blocks by one day.

**Fix:** Make the comparison use `(withdrawalUntilDay - 1) * 4` (or have `copperWithdrawalUntilDay` produce the end-of-day convention that matches `4 * day`). Add a boundary test at ticks 111/112/113.

**Regression scenarios**
- Positive: both the group and per-head paths expire at tick 112 for a day-1 dose.
- Negative: tick 111 remains blocked on both paths.

## Low

### F-07 — Mineral consumption does not post a ledger expense

**Where:** `src/farmbench/tools/livestock/registry-livestock-followups.ts#mineralsFollowup` (inventory debit with no `postLedgerEntry`); `src/farmbench/engine/livestock-nutrition.ts#applyMineralTick` (reserve consumption, no posting); contrast `src/farmbench/engine/livestock-tick.ts` feed-consumption posting at ~line 688.

**What happens:** Mineral purchase capitalises an inventory asset (`input-market.ts` `inventory` debit, `prepaid_expenses` credit). Consumption reduces the lot quantity/value but never posts the corresponding `feed`/`inventory` expense. The ledger `inventory` balance therefore diverges from the state inventory, while NAV (computed from state inventory) still falls.

**Fix:** Post the consumed lot value (`feed` or `mineral_supplement` debit, `inventory` credit) in the minerals handler and in the Night mineral/copper consumption path, mirroring the feed-consumption posting.

**Regression scenarios**
- Positive: a mineral dose reduces `inventory` account and increases the feed/mineral expense by the pro-rata lot value.
- Negative: an invalid lot/quantity leaves both inventory and ledger unchanged.

### F-08 — `manage_livestock` schema drops the feed hazard opt-in arguments

**Where:** `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` (reads `allowHazard`, `allowIncompleteRation`, `rationPolicy`); `src/farmbench/tools/input-schema-fallbacks.ts` / `registry.ts#fallbackInputSchema`.

**What happens:** The handler's hazardous-feed override (`allowHazard: true`) and the incomplete-ration opt-in (`allowIncompleteRation: true`) are not in the generated `manage_livestock` provider schema. `validateToolArgs` rejects them as additional properties (`must NOT have additional properties`). The `RATION_INCOMPLETE` opt-in and the `FEED_HAZARD_REFUSED` override branches are therefore unreachable through the public dispatcher. (The mineral path's copper poisoning is unaffected because `manage_livestock action=minerals` commits without `allowHazard`.)

**Fix:** Add `allowHazard`, `allowIncompleteRation` and `rationPolicy` (and their snake_case aliases) to the `manage_livestock` argument surface, and document them in the tool description. Alternatively remove the unreachable branches and document that hazardous feed can never be opted into.

**Regression scenarios**
- Positive: `validateToolArgs(manage_livestock, {action:'feed', ..., allowHazard:true})` is accepted and the feed commits the copper hazard.
- Negative: a `COPPER_TOXICITY` feed without `allowHazard` still returns `PRECONDITION_FAILED` (`FEED_HAZARD_REFUSED`).

## Informational notes (not ranked findings)

- `livestockSaleEnablingTool` maps `WITHDRAWAL_BLOCKED`, `WITHDRAWAL_ACTIVE` and `COHORT_MIXED_WITHDRAWAL` to the generic `manage_livestock action:inspect`. The gate names a reachable read but does not point at the release path; the observation's mineral copper block does show the countdown.
- `get_herd_status`, `get_welfare_report` and `assess_mineral_status` do not publish the copper band; it is only in `get_observation` (`mineral.copperBand`).
- The `manage_livestock` action description does not list `set_mineral_deficiencies` or `assess_copper_risk`; agents learn them from alerts (`supplement_minerals`, `assess_copper_risk`).
- `FOLLOWUP_ACTION_HANDLERS` maps `manage_livestock action=assess_mineral_status` to `deficienciesFollowup`, which mutates flags from derived state rather than acting as a pure read; the dedicated read-only `assess_mineral_status` tool is the safe read.

## Resolved / refuted leads (current source contradicts the prior finding)

| Prior lead | Current source | Verdict |
|---|---|---|
| Caller-forged deficiency flags can create/clear economic or health effects | `deficienciesFollowup` calls `deriveMineralDeficiencies(herd)` and stores the derived set; caller `deficiencyFlags`/`flags`/`deficiencies` are echoed in `ignoredArgs`; `mineralStatus`/`mineralBalanceReport` read persisted flags | **Refuted** |
| Hazard helpers have no live tick caller | `feedHazardTrigger` is called by `feedHazardLotNotice` (used in `advanceHerdForTick`); `assessFeedHazard` is called in the feed handler; `feedHazardHealthFactor` is called in `advanceHerdForTick` (line ~1467) | **Refuted** |
| MN-01 fully resolved | `attributionCapped`/`attributionCapHead` are published by the sale gate but the cap still produces detail-tier-dependent outcomes, no group withdrawal is persisted for the uncapped head, and the disclosure is dropped from the action response | **Still open** (F-02) |


## Implementation status (2026-12-31)

All findings from F-01 to F-08 are implemented and verified with targeted tests. No finding is left as follow-up.

| Id | Severity | Status | Files & symbols changed | Evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/tools/registry/w3-read-tools.ts#assessCopperRiskTool` (explicit `inputSchema` with `herdId`/`herd_id`, `productId`/`product_id`, `quantityKg`/`quantity_kg`); `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (`assess_copper_risk` required alternatives) | `validateToolArgs(assess_copper_risk, {herdId, productId, quantityKg})` → `ok:true`; missing quantity → rejected; sheep dry-run returns `assessment.poisoned:true` and leaves state reference unchanged. New test `tests/unit/agent-readiness-v6-mineral-copper-safety-farmer.test.ts` F-01. | `assess_copper_risk` now advertises and requires the quantity it already validated. |
| F-02 | Medium | Implemented and verified | `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning` (capped branch appends a herd-level `TreatmentRecord` without `animalIds`, reconciles `head` to the marked dead set, returns `attributionCapped`/`attributionDisclosure`); `src/farmbench/tools/livestock/registry-livestock-followups.ts#mineralsFollowup` returns `attributionCapped`, `attributionCapHead`, `attributionDisclosure`; `src/farmbench/engine/state/invariants-livestock.ts` requires a state-backed group withdrawal when `copperAttributionCapped` is true; `lat.md/livestock-systems.md` updated | New test F-02: 101-head flock → `WITHDRAWAL_BLOCKED` during 28 days, disclosure `{capHead:100, affectedHead:1}`, `head === active`, `active + dead === 101`; 100-head flock uncapped and clears. Updated stale `tests/unit/engine/chunk-t6-copper.test.ts` 101-head contract from `COHORT_MIXED_WITHDRAWAL` to `WITHDRAWAL_BLOCKED`. | A >100-head dose now blocks the whole flock with one shared group withdrawal instead of letting uncapped or clean animals sell during withdrawal. |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#herdWithdrawalTicks` now delegates to `herdWithdrawalTicksRemaining` (per-head stamps included); `src/farmbench/tools/registry/w3-read-tools.ts` `get_food_safety_status` publishes the same per-head-aware `ticksRemaining` | New test F-03: individual-detail copper dose → `get_herd_status`/`get_food_safety_status`/observation all publish the same active countdown; untreated flock inactive. | Herd-level withdrawal reads now agree with the authoritative sale gate. |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/livestock-nutrition.ts#applyNightlyCopperDose` returns `vetCostCents` and the settled `doseKey` (the inventory reserve debit is retained); `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` posts one once-keyed `veterinary` debit / `cash` credit per dose stamp | New test F-04: one Night settles one dose, `minerals.inventoryKg` decreases, `veterinary` debits rise; a second Night does not double-bill. | The Night copper dose now has the same accounting as the minerals handler. |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning` already appends a collision-free id suffix; `src/farmbench/engine/state/invariants-livestock.ts#assertHerdTreatments` already rejects duplicate treatment ids | New test F-05: two same-tick group doses produce two distinct treatment ids; CN-M duplicate-id invariant test remains green. | None beyond the fixed contract. |
| F-06 | Low | Implemented and verified | `src/farmbench/engine/livestock-cohorts.ts#animalWithdrawalUntilTick` (`(day - 1) * 4` convention, `withdrawalUntilTick` primary) | New test F-06: day-1 dose blocks at tick 111 and clears at 112 on both group and per-head paths. | None (already corrected in source; regression pinned). |
| F-07 | Low | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-followups.ts#mineralsFollowup` posts `feed` debit / `inventory` credit for the debited lot value on both the copper and ordinary supplement paths | New test F-07: dosing raises `feed` debits and `inventory` credits; invalid lot leaves the ledger untouched. | Ledger inventory now tracks the state inventory lot consumed for minerals. |
| F-08 | Low | Implemented and verified | `src/farmbench/tools/registry.ts#fallbackInputSchema` generated schema already advertises `allowHazard`, `allowIncompleteRation`, `rationPolicy`, `ration_policy` | New test F-08: `validateToolArgs(manage_livestock, {action:'feed', ..., allowHazard:true, allowIncompleteRation:true, rationPolicy:'strict'})` → `ok:true`. | None (already fixed in source; regression pinned). |

### Commands run

- `bun test tests/unit/agent-readiness-v6-mineral-copper-safety-farmer.test.ts` (12 pass, 0 fail)
- `bun test tests/unit/engine/chunk-t6-copper.test.ts` (9 pass, 0 fail)
- `bun test tests/unit/engine/copper-herd-projection.test.ts` (3 pass, 0 fail)
- `bun test tests/unit/agent-readiness-v6-colostrum-neonatal.test.ts` (23 pass, 0 fail)
- `bun test tests/unit/w3-read-tools.test.ts` (11 pass, 0 fail)
- `bun test tests/unit/entity-readiness/animals-sheep.test.ts` (35 pass, 0 fail)
- `bunx biome check` on all touched source/test files (0 errors; pre-existing warnings only)

### Unrelated blocker observed

- `bun test tests/sale-lineage.test.ts` fails at module init with `ReferenceError: Cannot access 'communityToolEntries' before initialization` (`src/farmbench/tools/registry.ts:201`). This reproduces when importing `src/farmbench/tools/registry/community.ts` alone and is caused by a cycle outside this report's scope; it is not caused by the F-01..F-08 changes (the touched files do not introduce the cycle and the new report test passes including the capped-attribution case).

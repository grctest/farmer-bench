# Findings and fixes — routine-procedures farmer

Severity scale (prompt §6): **Critical** core-loop blocker / state corruption / harness crash / money mint; **High** advertised capability dead / materially misleading / economically exploitable / major compliance gap; **Medium** partial mechanic / hidden state / material agent friction; **Low** localized schema/document/helper drift.

Counts: **Critical 0 · High 0 · Medium 3 · Low 3**.

Every finding is **source-verified** from the current tree; no runtime probe was run, so none claims runtime success.

---

## RP-02 — Medium — `followUpDueDay` is write-only (no reader, alert, or enabling tool)

**Status:** still open (prompt labels it Medium/Still-open; re-verified at current source owner).

**Evidence.** `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure` writes `followUpDueDay: clock.day + COMPLICATION_WITHDRAWAL_DAYS` at `:303` and declares it by module augmentation at `:21`. A repo-wide grep of `followUpDueDay` returns exactly those two lines — no consumer in `engine/observe.ts#buildObservation`, `engine/observe-alerts.ts`, `engine/observe-views.ts`, `tools/`, `runner/`, or any invariant. The *withdrawal* consequence is live (`recordTreatment` at `:285-294`, sale gate at `livestock-health.ts:205-249`), so only the follow-up branch is dead. An agent sees a withdrawal countdown via `get_herd_status` but no "complication follow-up due" alert and no named recovery tool.

**Why it matters (scope).** The persona's edge is banking bounded records that downstream systems can read. A written-but-unread deadline is hidden state and leaves a complication without an actionable follow-up step even though the design says due follow-ups should be discoverable (prompt §3.1).

**Exact fix.**
- Primary: in `src/farmbench/engine/observe.ts#buildObservation`, add a bounded `routineProcedureFollowUps` slice built from `state.livestock[].procedures` where `record.followUpDueDay > clock.day && record.yearIndex === clock.yearIndex`; each row `{herdId, procedureId, recordId, dueDay, withdrawalTicksRemaining, enablingTool: 'manage_livestock action:treat'}`. Mirror it into `src/farmbench/engine/tick.ts#runTick` notice emission via `src/farmbench/engine/observe-alerts.ts#scheduledDeadline` if a dated deadline row is wanted (or reuse `scheduledDeadline` directly in the observation tail). Keep it advisory/persisted-state-basis so it does not enter settlement.
- Alternative (if product decides follow-ups are not a mechanic): delete the field from the `HusbandryProcedureRecord` augmentation at `routine-husbandry.ts:19-24` and from the record literal at `:301-307`, and amend `lat.md/livestock-systems.md#Routine procedures` accordingly. Do not leave the write-only field in place.

**Positive regression scenario.** Seed a complication deterministically (force `uniform(seed,'husbandry.routine',…)` below the rate), call `get_observation`/`get_herd_status` on the same day, and assert a follow-up deadline row exists for that herd with `dueDay = procedure.day + 14`, a real `enablingTool`, and the blocking treatment id; assert the deadline disappears after the withdrawal lapses.

**Negative regression scenario.** A clean procedure produces no follow-up row; replaying the same observation twice produces no duplicate id; a forged record with `followUpDueDay` in the past is not surfaced as a live deadline; no settlement/read path mutates state while projecting the row.

---

## RP-NEW-01 — Medium — Procedure actions, species gates, costs and history are undiscoverable through every public tool

**Status:** new, source-verified.

**Evidence.**
- `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` order 81 (`manage_livestock`) description (`:96-97`) enumerates inspect/feed/water/collect/treat/sell/movement/report_disease/standstill_status/depopulate/minerals/colostrum/breed/reserves/growth_curve/shelter/microclimate/manage_feed_safety/parturition — **none of** `dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental`.
- `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS (`:3597-3629`)` lists 31 strings including `pen_cleaning` and `scrapie_tag` but omits the five procedures. A repo-wide grep shows this constant has **no consumer** — it is a documentation-only export, not an advertised enum.
- `src/farmbench/tools/livestock/lifecycle-verbs.ts#LIFECYCLE_VERB_GUIDE (`:42-99`)` publishes only incubate/place/molt/cull/pickup/dump; it is surfaced by `get_livestock_guide` (`livestock.ts#livestockGuide`, `:81`).
- `get_herd_status` (`foundation.ts:137-169,304-…`) never returns `herd.procedures`; `get_welfare_report` (`animal-care.ts:884-917`) returns only `procedureScore`; `get_observation` (`observe.ts:559-567`) returns only `procedureScore`/`procedureSaleMultiplier`. No tool publishes per-record history, `ROUTINE_PROCEDURES[].allowedSpecies`, `costCents`, `minSkill`, or `complicationRate`.
- `action` is a free-form `{type:'string'}` (`input-schema-fallbacks.ts:1846`), so guessed action strings dispatch — but an agent has no in-world source for the names, gates, or economics.

**Why it matters.** Execution and settlement are live, yet a text-only agent grounded solely in tool descriptions and reads cannot learn that the capability exists, cannot match a procedure to an eligible species/skilled operator, and cannot compute expected value. This is material agent friction (Medium), not a dead capability, because a guessed `action` does work.

**Exact fix.**
- In `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, extend the `manage_livestock` description with `dehorn, castrate, tag_id, hoof_trim, dental, pen_cleaning` and the `scrapie_tag → tag_id` sheep alias, each with `operatorId`/`herdId` and the note "caller `skill` is ignored; skill comes from the operator".
- In `src/farmbench/tools/livestock/livestock.ts#livestockGuide`, add a provider-visible `routineProcedures` array built from `ROUTINE_PROCEDURES` (`engine/routine-husbandry.ts:46-109`): `{id, label, costCents, minSkill, allowedSpecies, welfareDelta, complicationRate, enablingTool: 'manage_livestock action:<id>'}`. Import `ROUTINE_PROCEDURES` (and `isRoutineProcedure` for the parity check) rather than re-declaring a table.
- Either wire `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts:3597`) into `livestockGuide` as an advertised-action list, or delete it to remove the misleading doc-only enum. If kept, make it the union of every handler key across `LIVESTOCK_ACTION_HANDLERS`, `manageLivestockFollowups`, `HUSBANDRY_ACTION_HANDLERS` and `manageLivestockDepth`.
- Optionally extend `get_herd_status` (`foundation.ts#herdStatus`) with a bounded `procedures` projection (`id, procedureId, day, complication`) so an agent can verify what it banked.

**Positive regression scenario.** Call `get_livestock_guide`; assert every `isRoutineProcedure` id appears exactly once with a positive `costCents`, non-empty `allowedSpecies`, `minSkill` in 0..1, and a registered enabling tool; assert each enabling tool resolves through `enabling-tool-integrity` against provider-visible names.

**Negative regression scenario.** Assert schema/handler parity in both directions: no advertised routine action lacks a handler in `HUSBANDRY_ACTION_HANDLERS`, and no `HUSBANDRY_ACTION_HANDLERS` routine key is unadvertised; assert the old `tag` action is still absent and `scrapie_tag` remains advertised only as an alias; assert a caller-supplied `skill` is echoed in `ignoredArgs` and never changes skill.

---

## RP-NEW-04 — Medium — Shared procedure price multiplier has no consumer outside two live-head paths

**Status:** new, source-verified.

**Evidence.** `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` publishes `procedureMultiplier: procedureSaleMultiplier(herd.procedures, state.clock.day)` on every result (`:312`, `:494-497`), and `procedureAdjustedSaleCents`' docstring claims "every outlet prices a herd with the procedure history the observation already publishes" (`:139-145`). A grep of `procedureMultiplier` finds only its interface field and assignment — **no consumer**. A grep of `procedureAdjustedSaleCents` finds exactly two call sites, both in `src/farmbench/tools/livestock/registry-livestock.ts`: `cullQuoteForHerd` (`:2617-2620`) and `sellLivestock` live-head (`:2794-2801`). `sell_product`, the `manageLivestockDepth` auction path, and `send_to_processing` do not apply it. The *safety* gates remain uniform via `livestockSaleGate`; it is the clean-history *premium* that is uneven.

**Why it matters.** The docstring and the gate field assert a shared settlement truth that does not exist. A procedurally clean herd earns a premium only if the agent routes through one of two outlets; the same herd sold through a product/processor/auction outlet gets no benefit. That is materially misleading and an economic inconsistency (Medium).

**Exact fix.**
- Preferred: consume the authoritative gate field rather than re-deriving. In `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` and the auction settlement in `src/farmbench/tools/livestock/registry-livestock-depth.ts` (and `send_to_processing` in `src/farmbench/tools/registry/markets.ts` where a `sourceHerdId` is present), apply `procedureAdjustedSaleCents(base, gateResult.procedureMultiplier)` to the realized per-head/lot price, keyed to the persisted source herd, and echo any caller price override as `ignoredArgs`.
- If uniform premium is rejected as a product decision: remove `procedureMultiplier` from `LivestockSaleGateResult` (`livestock-sale-gate.ts:312`) and narrow the `procedureAdjustedSaleCents` docstring to "live cull and live-head outlets"; add an explicit note to `lat.md/livestock-systems.md#Movement, processing, and reportables` listing which outlets price procedure history. Do not leave a published-without-consumer authority.

**Positive regression scenario.** Two otherwise identical herds differ only in clean-vs-complicated procedure history; assert each sale outlet that prices a live herd (cull quote, live-head, processor, auction where applicable) realizes a strictly higher price for the clean herd, bounded by the ≤3% multiplier.

**Negative regression scenario.** With no procedure records, `procedureSaleMultiplier === 1.0` and no outlet changes price; a caller-supplied `procedureSaleMultiplier`/price key cannot raise the realized price; a complicated history docks every covered outlet by the same factor; no gate result carries an unused field.

---

## RP-03 — Low — Handler species-denial duplicates engine authority; invariant does not enforce record id/sequence uniqueness

**Status:** still open (prompt labels it Low; re-verified at current symbol owners).

**Evidence.**
- (a) The engine authority is `ROUTINE_PROCEDURES[].allowedSpecies` via `procedureAllowsSpecies` (`src/farmbench/engine/routine-husbandry.ts:46-122`, checked at `:240-242`). The handler `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#routineProcedureHusbandry` additionally hard-codes `speciesDeniedForSwine = new Set(['dehorn','hoof_trim','dental'])` at `:1393-1404`. It is redundant today (none of those three lists `swine`) but is a second species table that can drift from the engine list when a procedure/species is added.
- (b) `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState (`:466`, procedure block `:597-611`)` checks the 20-record cap, `isRoutineProcedure(record.procedureId)` and `day` in 1..365. It does **not** check that record ids are unique or that `herd.procedureSequence` is at least the highest numeric suffix, even though `applyRoutineProcedure` derives its sequence from retained ids (`routine-husbandry.ts:252-261`). The prompt's older pointer `assertExpansionState` is not the owner: `assertStateInvariants` calls `assertCropAnimalCareState` at `invariants.ts:141`.

**Why it matters.** Localized drift/uniqueness risk, not a current loop break: normal flow derives sequence from the max retained suffix and never collides.

**Exact fix.**
- (a) Delete the `speciesDeniedForSwine` set in `registry-livestock-husbandry.ts:1393-1404` and rely solely on `procedureAllowsSpecies` inside `applyRoutineProcedure`. If a more specific agent-facing rejection is desired, derive it: call `procedureAllowsSpecies(action, herd.speciesId)` in the handler and return `WRONG_SPECIES` with `allowedSpecies: ROUTINE_PROCEDURES[action].allowedSpecies` — no second hand list.
- (b) In `assertCropAnimalCareState` (`invariants-extra.ts:597-611`), add: unique `record.id` via a `Set`; `Number.isSafeInteger(herd.procedureSequence ?? 0)` and `procedureSequence >= max(/‑(\d+)$/ suffix)`; and non-negative finite `complicationCostCents`/`withdrawalTicks`/`followUpDueDay` when present. Import the suffix parser from `routine-husbandry.ts` or a dependency-free leaf to avoid duplicating the regex.

**Positive regression scenario.** Two distinct procedures on the same herd/day produce unique ids and a monotonically increasing `procedureSequence`; a forged state with a duplicate record id or a lowered `procedureSequence` passes/then fails the invariant exactly as expected.

**Negative regression scenario.** A procedure for a species not in `allowedSpecies` is refused with `SPECIES_NOT_ALLOWED`/`WRONG_SPECIES` after removing the handler set; a valid procedure on an allowed species is not refused; capped/pruned history still yields a fresh id.

---

## RP-NEW-02 — Low — Operator qualification ignores worker availability and employment

**Status:** new, source-verified.

**Evidence.** `src/farmbench/engine/routine-husbandry.ts#routineProcedureQualified (`:171-187`)` finds a worker by id and accepts a `livestock_safety` cert or a `stockperson` seam but never checks `workerAvailable(worker, worker.shiftHours)` or `worker.employed`. By contrast `stockOperatorQualified (`:151-169`)`, the shared herd-work/species-chore gate, explicitly requires `workerAvailable` and the same specialty. `routineOperatorSkill (`:132-142`)` likewise reads `state.labour.workers.find(id).skill` without an employment check, so a worker retained in the array with `employed:false` can still supply skill.

**Why it matters.** The persona "matches each procedure to a skilled operator"; an injured, ill, exhausted or terminated hand can currently satisfy the gate. Localized realism/friction defect (Low).

**Exact fix.** In `routineProcedureQualified`, after locating the worker, return false when `!worker.employed || !workerAvailable(worker, worker.shiftHours)`, then check cert/specialty as today. In `routineOperatorSkill`, treat a worker with `employed === false` as skill 0 (same as unknown id). Keep the owner/empty-id exemption unchanged. Add an `enablingTool: 'manage_workforce'` hint on the resulting `OPERATOR_NOT_QUALIFIED` (already present at `registry-livestock-husbandry.ts:1442`), optionally extending the reason to name rest/reassignment.

**Positive regression scenario.** A rested, employed `stockperson` (or cert holder) qualifies for dehorn; an owner call still qualifies. **Negative regression scenario.** The same worker with `employed:false`, or with an injury/illness/fatigue that fails `workerAvailable`, returns `OPERATOR_NOT_QUALIFIED` with no ledger/state change.

---

## RP-NEW-03 — Low — `husbandryProcedureScore` ignores `yearIndex` when aging records

**Status:** new, source-verified.

**Evidence.** `src/farmbench/engine/routine-husbandry.ts#husbandryProcedureScore (`:194-203`)` filters with `day - record.day <= 365` using only the day-of-year integer; `HusbandryProcedureRecord` carries both `yearIndex` and `day` (`:295-299`; `herd-state.ts:120-126`). Within a single 365-day season this is harmless, but across a year boundary a record from year 0 day 300 queried at year 2 day 100 yields `100-300 = -200 <= 365` and is still counted though ~465 days elapsed. The same shape feeds `procedureSaleMultiplier` and `livestock-sale-gate` (stage 4).

**Why it matters.** Repeatability/durability edge for multi-year runs; localized (Low) because the audited horizon is one 365-day season.

**Exact fix.** In `husbandryProcedureScore`, compute absolute ordinals with `yearIndex*365 + day` for both the query clock and each record (using `src/farmbench/core/calendar.ts#absoluteRunDay` or `DAYS_PER_CROP_YEAR`), filter `0 <= queryOrdinal - recordOrdinal <= 365`, and keep the same clamp/rounding. Update the helper's doc comment and `lat.md/livestock-systems.md#Welfare and husbandry` if it describes the window.

**Positive regression scenario.** A clean record at year 0 day 300 still counts at year 1 day 200 (~265 days). **Negative regression scenario.** The same record no longer counts at year 2 day 100 (~465 days); same-year records are unchanged; absent records keep `score 0.5`.

---

## Resolved since prior audit (historical → source-verified)

These items were reported as open in an earlier audit and are flagged **resolved** by the prompt's "Current implementation notes (post-remediation)" (historical). Each was re-checked against current source in this session (source-verified). Do **not** re-report them as open.

| Prior item | Current evidence | Status |
|---|---|---|
| **RP-01a** — procedure score only used by an invariant / not economically live | `livestock-welfare.ts:195-196,231-237` feeds welfare and `procedureSaleMultiplier`; `registry-livestock.ts:2617-2620,2794-2801` apply it to realized price via `livestock-sale-gate.ts#procedureAdjustedSaleCents`; `observe.ts:565` publishes it; `livestock-sale-gate.ts:494` exposes it | **Resolved** (core part); outlet uniformity remains RP-NEW-04 |
| **RP-01b** — `SKILL_TOO_LOW` named no real enabling tool | `registry-livestock-husbandry.ts:1443-1444` sets `enablingTool:'train_worker'`; `train_worker` registered at `labor-training.ts:26`, `manage_workforce` at `workforce.ts:37` | **Resolved** |
| **RP-01c** — caller-supplied `skill` could set procedure skill | `input-schema-fallbacks.ts#fallbackArgKeysFor:1417` filters `skill` for `manage_livestock`; `registry-livestock-husbandry.ts:1424,1446,1456` echoes it in `ignoredArgs`; `routine-husbandry.ts#routineOperatorSkill:132-142` is state-derived only | **Resolved** |
| Prior "caller-`skill` filtering / score-only-invariant / enabling tool" cluster | Same three citations above | **Resolved** |

**Still open from the prior audit (not re-reported as resolved):** RP-02 (Medium) and RP-03 (Low), each verified at its current symbol owner as documented above.

---

## Finding-to-stage map

| Finding | Stages |
|---|---|
| RP-02 | 1, 3, 6, 7 |
| RP-NEW-01 | 1, 2, 3, 4, 7 |
| RP-NEW-04 | 4, 7 |
| RP-03 | 2, 3, 6 |
| RP-NEW-02 | 2 |
| RP-NEW-03 | 4, 7 |

**No source, test, catalog, config, or `lat.md/` file was modified during this audit.**

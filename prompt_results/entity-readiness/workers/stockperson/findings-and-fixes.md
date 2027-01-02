# Findings and fixes

Re-derived on 2026-12-30 from the current tree for `prompts/plan-prompt/workers-08-stockperson.md`.

Method: static source verification. Evidence class `source-verified` only — runtime behaviour was not re-probed (no fixed-seed dispatcher probe was authorised in this pass).

Ranking: **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

## Ranked findings

### STK-01 — Critical — Night standing-duty rounds bypass the care-task cost and cash gate

- **Where:** `src/farmbench/engine/workforce.ts:820` `advanceStandingDuties` → `guardedDutyCareTask` (`workforce.ts:591`) → `recordCareTask` (`care.ts:459`).
- **What:** `advanceStandingDuties` records the care task (applying `CARE_TASK_SPECS[task].healthDelta`: vaccinate +1, deworm +1, foot_trim +1, vet +5) without charging `CARE_TASK_SPECS[task].costCents` and without checking `state.finance.cashCents`. The manual path `runDutyRound` (`workforce.ts:645`) checks cash and calls `pay(..., spec.costCents, CARE_EXPENSE_ACCOUNTS[task])`. A nightly roster therefore delivers full health gains (and NAV uplift via livestock value) for free, and a cash-drained farm can still run them. `hor` — a daily `deworm` roster avoids 1,500 c/day of supply; `vaccinate` avoids 5,000 c/interval; `vet` avoids 15,000 c/interval.
- **Fix:** in `advanceStandingDuties`, before `guardedDutyCareTask`, mirror `runDutyRound`: if `state.finance.cashCents < spec.costCents`, emit a `DUTY_UNAVAILABLE` notice with a structured `enablingTool: 'borrow_operating_line'` and skip; otherwise call the same `pay(...)` helper (once-keyed per duty/day) and return the debited state into `guardedDutyCareTask`. Reuse `runDutyRound`'s ordering so both paths settle identically.
- **Positive regression:** book `roster deworm` on a stockperson with 10,000 c cash; advance to Night; assert `veterinary` debit 1,500 c, cash reduced by 1,500 c, `healthPct` lifted once, and a second Night does not re-charge the same day.
- **Negative regression:** set cash to 100 c; advance a due `vet` duty; assert no care task recorded, `healthPct` unchanged, cash unchanged, and a notice naming the funding tool.

### STK-02 — High — `manage_livestock` health actions are not stockperson-gated

- **Where:** `src/farmbench/tools/livestock/registry-livestock-parasites.ts:26` `handleParasiteActions` (`drench`, `footbath`, `fec_test`), `registry-livestock-husbandry.ts:1003` `treatLivestock`, `call_vet` handler.
- **What:** these perform health-sensitive stock work (treatment, drench, footbath, FEC sampling, vet call) with no `SPECIALTY_FOR_CARE_TASK`/`stockOperatorQualified` check and no operator hours/fatigue. Only `husbandry_task` (`registry/animal-care.ts:462`), `manage_herd_work`, `run_herd_diagnostic`, `assign_task` and the care-duty roster enforce `stockperson`. A worker without the specialty (or no worker) can therefore do the work the specialty is advertised to gate.
- **Fix:** give each of these handlers the same gate as `husbandry_task`: read the optional `operatorId`; when a hired hand is named, require `workerAvailable` + `worker.skill >= SKILL_REQUIRED_FOR_CARE_TASK[task]` + `SPECIALTY_FOR_CARE_TASK[task]` (or `stockOperatorQualified`), returning a typed `OPERATOR_NOT_QUALIFIED` with `enablingTool: 'manage_workforce'`; when no operator is named, either treat as owner (keep allowed) or require a stockperson if any hired labour exists, consistently with `manage_herd_work`. Charge the bound hand's hours through `recordOperatorHoursWorked`/`bindChoreCrew`.
- **Positive regression:** assign `livestock` hand specialty `stockperson`; `treat` with `operatorId` succeeds, hours billed.
- **Negative regression:** same hand without stockperson; `treat`/`drench` returns `OPERATOR_NOT_QUALIFIED` and no ledger, health or treatment changes occur.

### STK-03 — High — `manage_herd_work` empty-`operatorId` bypass; `herd_work` order binds any hand

- **Where:** `src/farmbench/engine/routine-husbandry.ts:151` `stockOperatorQualified` (returns true when `operatorId` is `''` or `'W-owner'`), `src/farmbench/engine/herd-work.ts:477` `activateHerdWorkOrder` (binds any employed worker), `scheduler/index.ts:249` `SPECIALTY_FOR_OPERATION` (no `herd_work` entry).
- **What:** `manage_herd_work` mutating actions only enforce `stockOperatorQualified` on the *optional* `operatorId`. Omitting `operatorId` passes for anyone; `activateHerdWorkOrder` accepts any employed worker; `operatorQualifiedForOperation` never checks a specialty for the `herd_work` order. A non-stockperson hand can be bound to a muster order and a drench/trim/weigh completed with no stockperson qualification and no worker hours/fatigue charged.
- **Fix:** resolve the acting operator from the bound `herd_work` order (or require an explicit `operatorId` when hired labour exists); require `stockOperatorQualified(state, resolvedOperator)` inside `runDrenchDecision`/`runWeighSession`/`runHoofTrimSession` or in the `manage_herd_work` handler before the switch; add a `specialty` mapping entry / explicit check for `herd_work` and charge the operator's hours. Update `observe-views.ts:7200` `specialtyNote` if a mapping is added.
- **Positive regression:** bind a `stockperson` hand to the muster order and complete the drench → OK with hours booked.
- **Negative regression:** bind a plain `field` hand; `manage_herd_work action=drench` (with and without `operatorId`) refuses with `OPERATOR_NOT_QUALIFIED`, leaves the session incomplete and `fecEpg` unchanged.

### STK-04 — High — Night duty prerequisite failure still stamps the duty complete

- **Where:** `src/farmbench/engine/workforce.ts:820` `advanceStandingDuties` — the `guardedDutyCareTask` failure branch.
- **What:** when `guardedDutyCareTask` returns `{ ok: false }` (no ration lot for `feed`, missing `water_system` for `water`), the code adds a `DUTY_UNAVAILABLE` notice but then falls through, pushes a completion with `status` (`present`/`late`) and (when `status !== 'no_show'`) sets `lastDoneYearIndex`/`lastDoneDay` to today. The care ledger is never stamped, so the herd receives no care while the roster reports the duty done, and it cannot retry until the interval elapses.
- **Fix:** on a prerequisite failure, push a `no_show` (or explicit `skipped`) completion with `lastDone` unchanged, and do not credit duty hours/pay for that duty; alternatively `continue` after emitting the notice and push a `no_show` record so rotation advances.
- **Positive regression:** roster `feed` with no ration lot and advance Night: `DUTY_UNAVAILABLE` notice, completion `no_show`, `lastDone` unchanged, herd `lastFed*` unchanged; after ordering a ration lot the next Night records the task.
- **Negative regression:** with a ration lot present, the same Night advances `lastFed*` and payment exactly once.

### STK-05 — Medium — Two divergent drench paths (`manage_livestock action=drench` vs `manage_herd_work action=drench`)

- **Where:** `src/farmbench/tools/livestock/registry-livestock-parasites.ts:106` `drench` branch vs `src/farmbench/engine/herd-work.ts:665` `runDrenchDecision`.
- **What:** the mustered path clears `parasiteProgramme.fecEpg` when `efficacy >= 0.9`, stamps a `deworm` care task, moves the drench-resistance accumulator and uses the product's withdrawal ticks. The direct path (`manage_livestock action=drench`) raises `healthPct` but leaves `fecEpg` unchanged (so the persistent burden and `drenchAdvised` remain high), does not stamp `deworm` care, does not update resistance, and uses a hard-coded 48-tick withdrawal.
- **Fix:** have the direct `drench` handler delegate to `runDrenchDecision` (or at least: when targeted, set `fecEpg = 0`; call `recordCareTask(state, herdId, 'deworm', clock)`; update `drenchResistance`; use the catalogue `rule.defaultWithdrawalTicks`).
- **Positive regression:** with `fecEpg=500`, after an effective direct drench assert `fecEpg === 0`, a `deworm` care record exists, `drenchResistance` moved and `withdrawalTicks` equals the product rule.
- **Negative regression:** a blind repeat without a fresh FEC does not clear `fecEpg` and accrues resistance.

### STK-06 — Medium — Stock health outcomes are not skill/performance-scaled

- **Where:** `src/farmbench/engine/care.ts:459` `recordCareTask` (fixed `spec.healthDelta`), `src/farmbench/engine/herd-health-programme.ts:280` result `Math.round(draw*100)/100` (uniform, independent of skill), `workforce.ts:1342` `workerSkillFactor` (callers only `crop-completion-harvest.ts:1464` and `registry-livestock.ts:1753`).
- **What:** a 0.5 or 1.2 stockperson produces identical health deltas and diagnostic outcomes; coaching, warnings and performance never affect care. This also makes the wait/skill mechanic economically decorative.
- **Fix:** scale `recordCareTask`'s `healthDelta` (bounded) by a stock skill factor (`workerSkillFactor(state, operatorId)` when an operator is named; 1 for the owner path) and optionally bias the diagnostic `result` by `(skill - minSkill)`; record the operator on the care record so the projection uses the persisted worker.
- **Positive regression:** two stockpersons at 0.5 and 1.0 performing the same task yield different `healthPct` deltas consistent with the factor (monotonic, bounded).
- **Negative regression:** an unnamed owner still yields the legacy delta (1) and no worker seam read.

### STK-07 — Medium — No stockperson duty models movement/quarantine checks

- **Where:** `CARE_TASKS` (`care.ts:14`), `SPECIALTY_FOR_CARE_TASK` (`workforce.ts:126`), `TASK_KIND_SPECS` (`task-assignments.ts:54`).
- **What:** the prompt names movement checks and biosecurity progress as stockperson duties; the code exposes them only as direct actions (`manage_livestock action=movement`) and lazy sale-gate checks (`arrivalStandstill`, `checkLivestockSaleAllowed`). There is no care task, standing duty or chore kind for quarantine/movement checks, and a "missed check" produces no Night notice beyond the pre-existing `biosecurity:standstill` alert.
- **Fix:** add a `quarantine_check`/`movement_check` care task (healthDelta 0, cost 0, hours 0.25) mapped to `stockperson` in `SPECIALTY_FOR_CARE_TASK`, and a Night check that emits a notice when a herd carries a standstill/quarantine not re-verified (or record the check on the herd and clear nothing).
- **Positive regression:** book `quarantine_check` on a quarantined herd and see the check record on `care.recentTasks` and `lastInspection*`.
- **Negative regression:** skipping the check leaves the standstill alert in place; the sale gate remains blocked.

### STK-08 — Medium — Night duty hours are not bounded by the daily 1.5× shift cap

- **Where:** `src/farmbench/engine/workforce.ts:820` (duty hour accrual via `dutyHoursForWorkerOnDay`) vs `scheduler/index.ts` and `assign_task`, which enforce `workerWithinDailyShiftCap`.
- **What:** multiple due duties can exceed `worker.shiftHours * 1.5` and are still accrued at Night, whereas a work order or chore would be refused. This weakens the shared daily cap and can push a hand into overtime unnoticed.
- **Fix:** in `advanceStandingDuties`, accumulate the day's duty hours and skip (notice) a duty that would breach `withinOperatorDailyShiftCap` for that hand; or delegate the cap check to `dutyHoursForWorkerOnDay`.
- **Positive regression:** a 8 h hand (cap 12 h) with three due 1.5-hour duties accrues at most 12 h; any skip carries a notice.
- **Negative regression:** the cap is not bypassed by splitting into duties.

### STK-09 — Low — `MANAGE_LIVESTOCK_ACTIONS` export is stale / zero-caller and omits parasite actions

- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts:3660`.
- **What:** the exported list has no caller and omits `fec_test` and `drench` (which `handleParasiteActions` serves) while including `footbath`/`fly_control`; the `manage_livestock` description also omits those actions (only `famacha_score`). The live schema is the fallback arg key table, so the actions are callable but undiscoverable from the export/description.
- **Fix:** add `fec_test`/`drench` to `MANAGE_LIVESTOCK_ACTIONS` (and to the tool description), or delete the zero-caller export and generate the enum from the handler dispatch table.
- **Positive regression:** schema parity test asserting every handler action appears in the published action vocabulary.
- **Negative regression:** none expected (doc/type only).

### STK-10 — Low — Night duty notices carry the enabling tool only in free text

- **Where:** `workforce.ts:870-895` (`DUTY_UNAVAILABLE` message contains `${blocker.code} (${blocker.enablingTool})`), `workforce.ts:673` (`runDutyRound` returns structured `data.enablingTool`).
- **What:** the Night path puts the enabling tool inside the message string; the agent must parse text to find `manage_workforce`/`order_input`/`repair_infrastructure_asset`. Manual paths return it in `data`.
- **Fix:** add a structured `enablingTool` field to the `DUTY_UNAVAILABLE` notice (the `NoticeState` type may need a field or the notice code map may need an entry).
- **Positive regression:** a Night `DUTY_UNAVAILABLE` notice has `enablingTool: 'manage_workforce'` in its data/fields.
- **Negative regression:** n/a.

### STK-11 — Medium — No per-task PPE/biosecurity gate for deadstock, quarantine or vet duties

- **Where:** `src/farmbench/engine/labour-compliance.ts` `ppeStatus` (farm-level factor), `src/farmbench/engine/labor-system.ts:246` `rollInjury`.
- **What:** PPE lowers the Night injury hazard globally; it never gates a disposal, quarantine or vet action. A stockperson can dispose of dead stock, handle quarantine or assist a vet with no PPE stock.
- **Fix:** add a pre-task PPE check (drawing from `PPE_PROFILES`/`usablePPEQuantity`) for the dispose/quarantine/vet care tasks, returning a typed `PPE_REQUIRED` with `enablingTool: 'buy_ppe'` (or the registered purchasing tool); count the allocated quantity as used.
- **Positive regression:** with PPE stock, dispose succeeds; without, it is refused with `PPE_REQUIRED`.
- **Negative regression:** the injury hazard factor remains unchanged for tasks that do not require PPE.

## Open / non-findings confirmed in source

- `stockperson` is a specialty (`WORKER_SPECIALTIES.stockperson`, label "Stock handling and health", `minSkill 0.5`), not a role; no stockperson role or wage band.
- `setWorkerSpecialty` enforces the skill floor; `manage_workforce action=hire` + specialty rolls back to pre-hire state on failure.
- `SPECIALTY_FOR_OPERATION` has no stockperson entry by design (documented in `observe-views.ts:7200`); stock work is bound via `SPECIALTY_TASK_REQUIREMENTS` and `SPECIALTY_FOR_CARE_TASK`.
- Payroll, overtime, workers' comp, payroll penalty, morale, resignation risk, injury, illness and night-work exposure are live and persisted.
- BCS, FEC-diagnostic, quarantine, deadstock compounding, disposal, footprint standstill and the observation path are wired.
- `rollInjury` and `runNightDomainPasses` remain internal (not exported) — expected, not a defect.

## Regression harness notes

- Each finding's scenarios belong in the existing unit suite (`tests/unit/`): add a focused test per finding rather than a broad snapshot. Test seeds should be fixed and deterministic.
- A fixed-seed 365-day dispatcher probe was not run (no operator authorisation). When authorised, one should cover: assign stockperson → roster a care duty → advance 365 days → assert terminal state, no invariant failure, and the STK-01/STK-04 fixes.

## Implementation status

Implemented and verified on 2027-01-02 with targeted `bun test` runs only (no whole-repo tsc, full suite, build or golden regeneration). Regression file: `tests/unit/entity-readiness/workers-stockperson-fixes.test.ts` (13 tests, all pass).

| Finding | Status | Fix location | Evidence |
|---|---|---|---|
| STK-01 Night duty cost/cash gate | Verified already fixed | `engine/workforce.ts` `advanceStandingDuties` (cash guard + `pay` before care) | `STK-01` test: deworm posts one 1,500 c veterinary debit, cash reduced once, repeat Night does not re-charge; LW-01 cash-starved test passes |
| STK-02 `manage_livestock` health actions ungated | Implemented | `tools/livestock/registry-livestock.ts` (`STOCK_OPERATOR_TOOL_ACTIONS` gate for `treat`/`drench`/`footbath`/`fec_test`/`call_vet` when `operatorId` names a hired hand) | `STK-02` tests: plain named hand refused `OPERATOR_NOT_QUALIFIED` with `enablingTool: manage_workforce`, no mutation; stockperson runs `fec_test` OK |
| STK-03 `manage_herd_work` empty-`operatorId` bypass | Implemented | `tools/registry/herd-work.ts` (omitted `operatorId` resolves the session's bound `herd_work` work-order operator before `stockOperatorQualified`) | `STK-03` tests: plain hand bound to the muster refused with and without `operatorId`; stockperson completes the drench |
| STK-04 prereq failure still stamps complete | Implemented | `engine/workforce.ts` `advanceStandingDuties` (prereq failure now pushes a `no_show` completion, leaves `lastDone` unchanged, skips pay/attendance) | `STK-04` tests: feed with no ration lot → `no_show`, `lastDone` unchanged, no care stamp/ledger; ration lot present → advances and stamps `lastFedDay` |
| STK-05 direct drench diverges | Implemented | `tools/livestock/registry-livestock-parasites.ts` (`drench` now also calls `recordCareTask(...,'deworm')`; it already shared `applyDrenchProtocol` clearing `fecEpg`, resistance and withdrawal ticks) | `STK-05` test: `fecEpg` → 0, `deworm` care record, resistance falls from 0.5, `withdrawalTicks` = 48 (rule default) |
| STK-06 stock outcomes not skill-scaled | Implemented | `engine/care.ts` `recordCareTask` accepts `{ skillFactor }`; `engine/workforce.ts` `guardedDutyCareTask` passes `workerSkillFactor` for a named hired hand | `STK-06` test: skill 0.5 vs 1.0 stockperson produce 0.99 vs 1.04 health delta (monotonic, bounded); owner/unnamed path stays 1 |
| STK-07 no quarantine/movement duty | Implemented | `engine/care.ts` new `quarantine_check` care task (healthDelta 0, cost 0, hours 0.25, stamps `lastInspection*`); `engine/workforce.ts` `SPECIALTY_FOR_CARE_TASK.quarantine_check = 'stockperson'` | `STK-07` test: `husbandry_task task=quarantine_check` succeeds and stamps the inspection ledger |
| STK-08 Night duty hours breach 1.5× cap | Implemented | `engine/workforce.ts` `advanceStandingDuties` accumulates day + in-loop duty hours and skips with `DUTY_UNAVAILABLE`/`OPERATOR_EXHAUSTED` via `withinOperatorDailyShiftCap` | `STK-08` test: 2 h hand (cap 3 h) accrues <= 3 h, skip notice raised, earlier duty still advances |
| STK-09 `MANAGE_LIVESTOCK_ACTIONS` stale | Verified already fixed | `tools/livestock/registry-livestock.ts` `ALL_MANAGE_LIVESTOCK_ACTIONS` is derived from handler tables and includes `fec_test`, `drench` | `STK-09` test asserts both actions are published |
| STK-10 `DUTY_UNAVAILABLE` lacks structured tool | Implemented | `engine/workforce.ts` all three `DUTY_UNAVAILABLE` notices now set `enablingTool` (blocker / `borrow_operating_line` / prerequisite tool) | `STK-04` test asserts `notice.enablingTool === 'order_input'` |
| STK-11 no per-task PPE gate | Verified already fixed | `engine/workforce.ts` `PPE_REQUIRED_FOR_CARE_TASK` (`vaccinate`/`vet`/`dispose` → `gloves`) checked in `careTaskBlocker` | `STK-11` test: `dispose` without gloves refused `PPE_REQUIRED`; LW-02 tests pass |

### Commands run

- `bun test tests/unit/entity-readiness/workers-stockperson-fixes.test.ts` → 13 pass, 0 fail
- `bun test tests/unit/entity-readiness/workers-livestock-worker.test.ts tests/unit/engine/enh-slice-11.test.ts` → 26 pass, 0 fail
- `bun test tests/unit/entity-readiness/workers-stockperson.test.ts tests/unit/engine/workforce.test.ts` → 27 pass, 3 fail (all 3 pre-existing in the shared tree and untouched by these fixes: SP-03 `verifyTask` re-review, SP-04 stale `withdrawalTicks` 56 vs 48, SP-07 `choreHoursReserved` 0)
- `bun test tests/unit/engine/herd-work.test.ts tests/unit/engine/herd-work-v6.test.ts tests/unit/tools/w1b-livestock-tool-fixes.test.ts` → 33 pass, 1 fail (pre-existing schema key `rationId` missing)
- `bun test tests/unit/w4-care.test.ts` → 11 pass, 1 fail (pre-existing `PRODUCT_SPECIES_MISMATCH` expectation)

### Blockers / limits

- No whole-repo `tsc`, full suite, build, golden regeneration or 365-day dispatcher probe was run (out of scope per the working agreement).
- Pre-existing failures listed above live in shared files owned by other workers; they were not modified or reverted.

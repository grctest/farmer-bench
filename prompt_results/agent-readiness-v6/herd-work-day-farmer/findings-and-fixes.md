# Findings and fixes — herd-work-day farmer

Re-derived on 2026-12-29 from the current tree for
`prompts/scenario-prompts/54-herd-work-day-farmer.md`. Sources only; no runtime
probe.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money
mint), **High** (advertised capability dead, materially misleading, exploitable,
major compliance gap), **Medium** (partial mechanic, hidden state, material
friction), **Low** (localized schema/doc/helper drift).

Each finding names an exact file and symbol, an exact proposed fix, and a
positive + negative regression scenario.

---

## HWD-01 — High — `NOT_YET_DUE` is unregistered, so an early completion becomes `HARNESS_ERROR`

**Evidence: source-verified.**

`src/farmbench/engine/herd-work.ts#herdWorkCompletionGate` returns the literal
`'NOT_YET_DUE'`:

```ts
if (dueOrdinal > nowOrdinal) return 'NOT_YET_DUE';
```

`runWeighSession`, `runHoofTrimSession` and `runDrenchDecision` pass that string
straight into `HerdWorkResult.code`. The tool returns it unchanged from
`tools/registry/herd-work.ts#herdWorkToolEntries`. In
`src/farmbench/runner/dispatcher.ts` (just after `tool.invoke`):

```ts
if (!isKnownToolCode(result.code)) { ... 'HARNESS_ERROR' ... }
```

`isKnownToolCode` (`src/farmbench/tools/tool-codes.ts`) does not contain
`NOT_YET_DUE` (checked: it does not appear in `TOOL_RESULT_CODES`,
`BOUNDARY_RESULT_CODES`, `CANONICAL_TOOL_ERROR_CODES`, `LEGACY_TOOL_CODE_ALIASES`
or `ERROR_CODES`). Any agent that calls `weigh`/`trim`/`drench` on a session
before its scheduled day therefore gets a `HARNESS_ERROR` envelope with
`harness: true`, and the fault is appended to `session.harnessErrors`;
`providers/session.ts` then ends the attempt as `agent_failure` with
`failureClass: 'harness_error'` (`season/attempt.ts`). An ordinary, recoverable
agent mistake — calling a just-booked session one day early — is scored as a
harness failure.

**Fix.** In `src/farmbench/tools/tool-codes.ts`, register `NOT_YET_DUE` in the
handler-code inventory (`TOOL_RESULT_CODES`) so it is classified as a domain
rejection (`rejected`, not `harness`). Alternatively (or additionally) have
`herdWorkCompletionGate` return `PRECONDITION_FAILED` with a `gate: 'NOT_YET_DUE'`
data field, and add that field to the handler payload. Registering the code is
the minimal change because `herdWorkAlerts` and the tests already use the
`NOT_YET_DUE` name.

**Positive regression.** Book a `weigh` session for `clock.day + 1`, call
`manage_herd_work action=weigh` the same day: the envelope is
`code: 'NOT_YET_DUE'`, `status: 'rejected'`, `harness` absent, no
`harnessErrors` entry, and state unchanged (session still incomplete, cash
unchanged).

**Negative regression.** A boundary test that walks every `code:` literal
emitted under `src/farmbench/tools/` and asserts each resolves in
`isKnownToolCode` still fails on any newly introduced unregistered code (so the
fix does not weaken the guard).

---

## HWD-02 — Medium — Completion payload under-reports the session cost

**Evidence: source-verified.**

`runWeighSession`, `runHoofTrimSession` and `runDrenchDecision`
(`src/farmbench/engine/herd-work.ts`) all return:

```ts
data: { ..., costCents: chore.overtimeCents, ... }
```

`chore.overtimeCents` is the direct-chore overtime (usually 0). The full session
cost (`HERD_WORK_KINDS[kind].costCents`: 1,500 / 3,000 / 2,000) is posted
separately by `postHerdWorkSessionCost` (once-keyed `herdwork:<id>`). An agent
that reconciles "what did this call cost" against `navCents`/cash sees
`costCents: 0` while cash fell by 1,500–3,000, and cannot reconcile the ledger
from the tool response.

**Fix.** In `engine/herd-work.ts`, return both numbers from all three
completion paths, e.g. `sessionCostCents: session.costCents` (and rename the
existing field to `overtimeCents`), or make `costCents` the total
(`session.costCents + chore.overtimeCents`). Update the doc comment in
`tools/registry/herd-work.ts` and `lat.md/livestock-systems.md` to name the
same field.

**Positive regression.** Complete a weigh session and assert
`data.sessionCostCents === 1500` and `data.overtimeCents === 0`; complete nine
direct chores in one phase and assert the overtime field equals
`herdChoreOvertimeCostCents()`.

**Negative regression.** A cash-delta test compares the ledger cash debit for
`herdwork:<id>` with the completion envelope's reported session cost; they must
match (or both be absent).

---

## HWD-03 — Medium — Vaccine cold-chain efficacy has no recovery path

**Evidence: source-verified.**

`src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` is
`Math.max(0, 1 - excursions * 0.1)`, and `advanceHerdWorkNight`
(`src/farmbench/engine/herd-work.ts`) increments `fridgeExcursions` on every
night at ≥ 9 °C and never decrements or clears it. There is no public
`manage_fridge` action and no action that replaces vaccine stock. Two
consequences:

- after ~10 outage nights the efficacy is permanently 0 for the rest of the run;
- the only recovery the agent can effect is restoring power
  (`repair_infrastructure_asset` / generator), which stops new excursions but
  does not restore efficacy.

The "observable and recoverable" gate fails for this stage.

**Fix.** Add a recoverable path in `engine/herd-work.ts`: a
`resetColdChain`/`replaceVaccineStock` operation (reached through
`manage_herd_work action=status`? — better a new `action: 'restock_vaccine'` in
`herdWorkToolEntries`, priced, once-keyed, clearing `fridgeExcursions` only on
a powered, in-range fridge) or a bounded excursion decay (e.g. −1 excursion per
14 powered nights at target temperature). Publish the enabling tool in
`herdWorkAlerts`/`herdWorkAlerts` payload and the status readout.

**Positive regression.** Force 3 excursions, restore `gridUp: true`, run 14
powered nights: efficacy rises from 0.7 (or excursions drop) as published, and
the new action is named in `manage_herd_work action=status` when efficacy < 1.

**Negative regression.** With no power, the recovery action must refuse
(`PRECONDITION_FAILED`) and must not change efficacy; an outage still adds an
excursion per night at/above 9 °C.

---

## HWD-04 — Medium — Drench decision has no economic expression on the opening farm

**Evidence: source-verified.**

- The canonical opening scenario (`engine/scenario.ts#LIVESTOCK`) is one
  `layer` flock (`H-001`, 60 head). `TREATMENT_PRODUCT_RULES` in
  `engine/livestock-husbandry.ts` licenses `wormer` for
  `sheep|beef_cow_calf|dairy_cow|swine` only, so a drench on the opening herd is
  refused `PRODUCT_SPECIES_MISMATCH`.
- The only settlement that consumes FEC burden is
  `parasiteLoadForHerd` (`engine/livestock-husbandry.ts`) → `advanceHerdForTick`
  (`engine/livestock-tick.ts`), which returns a zero load (`intakeFactor: 1`,
  `healthPenaltyPerDay: 0`) whenever `state.paddocks` is empty or the paddock
  has no persisted `parasiteLoad`. The opening scenario defines no paddocks
  (`rg paddocks src/farmbench/engine/scenario.ts` → none).
- Therefore a targeted drench's only realised effects are
  `healthPct += round(efficacy*2)` (2 points) + the `deworm` care task
  (`healthDelta: 1`) + a 48-tick withdrawal block, for 2,000 c.

**Fix.** (a) publish a layer-licensed anthelmintic (e.g. add a `wormer-poultry`
rule) so the opening flock can take the action at all; and (b) let a paddock-free
herd carry a persisted `parasiteProgramme` load (or seed `parasiteLoad` on the
opening housing/paddock) so an FEC result actually converts into avoided intake
loss. Alternatively document that the persona must first buy a ruminant herd and
a paddock, and price the session accordingly.

**Positive regression.** A seed with a paddock at `parasiteLoad = 0.6` and a
positive FEC: a targeted drench at efficacy 0.95 raises health and the next
Night's `parasiteLossCents` (or intake factor) improves relative to an
untreated control.

**Negative regression.** With no paddock / no persisted load, `drench` still
reports `burdenCleared: true` but the tick's intake factor stays 1 (so the
report does not over-claim a benefit).

---

## HWD-06 — Low — `task` alias is declared and honoured but rejected by conditional validation

**Evidence: source-verified.**

`manage_herd_work`'s hand-written schema declares `task: { type: 'string' }`
(`tools/registry/herd-work.ts:120`), and the handler reads
`stringArgAny(input,'kind') || stringArgAny(input,'task')`. But
`CONDITIONAL_REQUIRED_TOOL_ARGS.manage_herd_work` in `tools/registry.ts` lists
only `['kind']` for `schedule`. `validateToolArgs` therefore rejects
`{action:'schedule', herdId, task:'weigh'}` before the handler runs.

**Fix.** In `src/farmbench/tools/registry.ts`, change the `schedule` required
group from `['kind']` to `['kind', 'task']` (and/or add `task` to
`TOOL_ARG_KEYS_BY_NAME.manage_herd_work`).

**Positive regression.** `manage_herd_work action=schedule herdId=H-001
task=weigh` passes validation and books a weigh session.

**Negative regression.** `{action:'schedule', herdId}` with neither `kind` nor
`task` still returns `VALIDATION_ERROR`, and an unknown `task:'wizard'` is still
`VALIDATION_ERROR`.

---

## HWD-07 — Low — Weigh baseline gaps: no `guardian_dog` weight; daytime BCS append

**Evidence: source-verified.**

`DEFAULT_CULL_WEIGHT_KG` (`engine/livestock-breeding.ts`) has entries for 7
species and no `guardian_dog`; `runWeighSession` falls back to a hard-coded
`80` kg when the species key is missing. A weigh session on a working dog would
write `avgWeightKg ≈ 80`. Also `runWeighSession` calls `nextBcsHistory({...,
night: true})` while the action is `M/A/E`, so a daytime weigh appends to a
nightly buffer (up to 14 entries), letting a busy muster day add multiple BCS
points that the tick did not produce.

**Fix.** Add `guardian_dog` to `DEFAULT_CULL_WEIGHT_KG` (or refuse a weigh on a
working animal in `runWeighSession`, mirroring
`workingAnimalNotSaleable`). Pass the actual phase predicate (`night:
state.clock.phase === 'night'`) or a dedicated `muster` flag to
`nextBcsHistory` instead of forcing `night: true`.

**Positive regression.** A sheep weigh still writes a species baseline (80 kg);
a guardian dog weigh reports its published baseline rather than 80 kg; a
daytime weigh appends at most one BCS entry per day.

**Negative regression.** Repeating the same weigh session id still returns
`ALREADY_CONTAINED`, and the history stays ≤ 14.

---

## HWD-08 — Low — `status` names no enabling tool when no session is booked

**Evidence: source-verified.**

`tools/registry/herd-work.ts` `case 'status'` returns `nextSession: null` when
there is no incomplete session, and no top-level `enablingTool`. An agent
orienting on a fresh farm is not told to call
`manage_herd_work action=schedule`, and a drench with no FEC is not told to run
`run_herd_diagnostic` until the call itself fails.

**Fix.** Add `enablingTool: 'manage_herd_work'`, `nextAction: 'schedule'`, and
(when any session is a drench and no persisted FEC exists) `fecEnablingTool:
'run_herd_diagnostic'` to the `status` payload. Mirror the same fields on the
`observe.ts` `herdWork` view.

**Positive regression.** Fresh opening farm: `status` returns `nextSession:null`
with `enablingTool: 'manage_herd_work'` and `nextAction: 'schedule'`.

**Negative regression.** With a booked session, `nextSession.enablingTool` is
still `manage_herd_work`.

---

## HWD-09 — Low — Body condition does not reach the welfare index

**Evidence: source-verified.**

`herdWelfare` (`engine/livestock-welfare.ts`) reads space/housing/health/bedding/
SCC/care/procedure/facility; it never reads `conditionScore` or
`avgWeightKg` (`rg conditionScore|avgWeightKg src/farmbench/engine/livestock-welfare.ts`
→ no hits). A falling BCS therefore does not reduce welfare, does not appear in
the welfare band/premium, and does not affect processor acceptance, even though
it does affect cull/auction value.

**Fix.** Add a BCS component to `herdWelfare` (bounded 0..100, e.g. score 1→0,
5→100) or document explicitly that welfare excludes condition. If added, keep
`welfarePremiumMultiplier` and `WELFARE_MINIMUM_STANDARD` calibrated so a
score-3 herd is unchanged.

**Positive regression.** Set `conditionScore: 1` vs `5` on otherwise identical
herds: welfare score and band differ in the documented direction, and
`welfarePremiumMultiplier` still accepts a prime herd.

**Negative regression.** A herd with no `conditionScore` field still scores
exactly as before (neutral default), so opening runs and hashes do not drift.

---

## HWD-10 — Low — No alert or deadline for a stale FEC before a drench

**Evidence: source-verified.**

`herdWorkAlerts` only fires for due sessions and fridge temperature.
`derivedFec` happily returns a `daysSinceFec` older than `FEC_VALID_DAYS`, and
`drenchEfficacy` quietly scores the drench as blind (0.45–0.6) rather than
prompting a re-test. There is no observation-time signal that the herd's FEC is
stale.

**Fix.** In `herdWorkAlerts` (or `herdDecisionProjection`), add a `low`
`herdwork:fec-stale:<herd>` alert when the persisted FEC is older than
`FEC_VALID_DAYS` and the herd has a pending or recent drench; name
`run_herd_diagnostic` as the enabling tool.

**Positive regression.** A herd with a 30-day-old FEC raises the stale-FEC alert
with `enablingTool: 'run_herd_diagnostic'`.

**Negative regression.** A herd with no FEC data raises no stale alert (the
drench `PRECONDITION_FAILED` path is the authority).

---

## HWD-11 — Low — Completion does not re-check cash

**Evidence: source-verified.**

`scheduleHerdWorkDay` refuses booking when `state.finance.cashCents <
profile.costCents`, but `postHerdWorkSessionCost` posts the debit at completion
with no cash check (`postLedgerEntry` allows a negative cash balance). A booking
made while flush can settle after the agent has spent the cash, leaving
`finance.cashCents` negative and potentially tripping later finance gates.

**Fix.** In `postHerdWorkSessionCost`, either (a) check
`state.finance.cashCents >= session.costCents` and, if short, accrue the cost to
`accounts_payable` (using `payOrAccrue`) rather than overdrafting cash, or
(b) restate the booking as a reservation that is re-validated at completion.

**Positive regression.** Drain cash between booking and completion: the
completion still succeeds, posting the shortfall to `accounts_payable`, with
`cash` unchanged.

**Negative regression.** A solvent farm settles exactly as today (one 1,500 c
cash debit), producing no accounts-payable entry.

---

## HWD-12 — Low — Observation `herdWork` slice drops `workOrderId`

**Evidence: source-verified.**

`observe.ts` builds `herdWorkView.sessions` with
`{id, herdId, kind, scheduledYearIndex, scheduledDay, costCents, complete,
completedPhaseKey}` — it strips `workOrderId`, so the agent cannot connect the
observation session to the proposed `herd_work` work order (which the
`manage_herd_work status` action does return).

**Fix.** Add `...(session.workOrderId === undefined ? {} : { workOrderId:
session.workOrderId })` to the `herdWorkView.sessions` mapping in
`src/farmbench/engine/observe.ts`.

**Positive regression.** A booked session appears in `observation.herdWork` with
the same `workOrderId` as `manage_herd_work status` and the work-order list.

**Negative regression.** A legacy session without `workOrderId` still omits the
key (no canonical-hash drift for legacy states).

---

## Resolved since the previous re-read (re-verified here)

| Id | Old claim | Current source evidence |
|---|---|---|
| HW-01 | `scheduleHerdWorkDay` posts cost without a queued work-order/activation path | It no longer posts at booking; booking creates a proposed `herd_work` work order and `data.activationPath: 'activate_work_order'`; `tools/registry-work-order-activation.ts` routes `herd_work` to `activateHerdWorkOrder` (`engine/herd-work.ts`). Cost posts once at completion. |
| HW-02 | Caller `skill` ignored but not echoed on success | `tools/registry/herd-work.ts` collects `['skill','operatorSkill']` into `ignoredArgs` and spreads `...operatorEcho` on every success *and* refusal. |
| HW-04 | `feedHazardTrigger` had no live caller | `feedHazardLotNotice` (which calls `feedHazardTrigger`) is called from `engine/livestock-tick.ts#advanceHerdForTick` with a `uniqueNoticeId('NOTICE-FEEDHAZARD-...')`. |
| HW-05 | Species cull weights, `vaccineEfficacy` re-export, `advanceHerdWorkNight` on all Night paths | `DEFAULT_CULL_WEIGHT_KG` is species-specific; `herd-work.ts` re-exports `vaccineEfficacy` from `vaccine-efficacy.ts`; `labor-system.ts#runNightDomainPasses` calls `advanceHerdWorkNight` (used by both the hired-crew and owner-only branches). |
| HWD-05 | Completed sessions were never pruned | `pruneCompletedHerdSessions` in `engine/herd-work.ts` keeps the newest completed rows when a new booking needs room. |

## Note on prior report

The previous `herd-work-day-farmer` report (dated 2026-12-28) recorded only a
static anchor-existence pass. This run replaces every file in the folder with
current-source findings; `prior/` and `probes/` (if present) were left
untouched.

---

## Implementation status (post-remediation)

Implemented on 2026-12-31. All findings below were fixed at the root cause and
covered by targeted regressions in
`tests/unit/engine/herd-work-v6.test.ts`. No finding was left partially
implemented.

| Id | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| HWD-01 | High | Implemented and verified | `src/farmbench/tools/tool-codes.ts` (`TOOL_RESULT_CODE_LITERALS`, `DOMAIN_REJECTION_CODES`); `herdWorkCompletionGate` unchanged and now classified as a domain rejection | `herd-work-v6.test.ts` HWD-01 (registered code + `NOT_YET_DUE` envelope, state unchanged) |
| HWD-02 | Medium | Implemented and verified | `src/farmbench/engine/herd-work.ts` `runWeighSession`, `runHoofTrimSession`, `runDrenchDecision` (return `sessionCostCents`, `overtimeCents`, total `costCents`) | `herd-work-v6.test.ts` HWD-02 (payload vs ledger debit) |
| HWD-03 | Medium | Implemented and verified | `src/farmbench/engine/herd-work.ts` `restockVaccine`, `VACCINE_RESTOCK_COST_CENTS`, `herdWorkGuidance`, `herdWorkAlerts`; `src/farmbench/tools/registry/herd-work.ts` `restock_vaccine` action and status recovery block | `herd-work-v6.test.ts` HWD-03 (powered restock clears excursions; dark refusal; status names action) |
| HWD-04 | Medium | Implemented and verified | `src/farmbench/engine/livestock-husbandry.ts` `TREATMENT_PRODUCT_RULES.wormer` (adds `layer`, `broiler`) and `parasiteLoadForHerd` (persisted `fecEpg` burden for paddock-free herds); `src/farmbench/engine/herd-work.ts` `runDrenchDecision` clears the standing paddock load through `clearParasiteLoad` | `herd-work-v6.test.ts` HWD-04 (layer drench clears FEC burden; paddock burden falls and intake factor improves) |
| HWD-06 | Low | Implemented and verified | `src/farmbench/tools/registry.ts` `CONDITIONAL_REQUIRED_TOOL_ARGS.manage_herd_work` schedule group now `['kind', 'task']` | `herd-work-v6.test.ts` HWD-06 (`task` validates and books; missing kind/task and unknown task are refused) |
| HWD-07 | Low | Implemented and verified | `src/farmbench/engine/livestock-breeding.ts` `DEFAULT_CULL_WEIGHT_KG.guardian_dog = 25`; `src/farmbench/engine/herd-work.ts` `runWeighSession` limits a muster to one BCS append per herd per day | `herd-work-v6.test.ts` HWD-07 (dog reading 20–30 kg; second same-day weigh does not grow the history; repeat is `ALREADY_CONTAINED`) |
| HWD-08 | Low | Implemented and verified | `src/farmbench/engine/herd-work.ts` `herdWorkGuidance`; `src/farmbench/tools/registry/herd-work.ts` `status` payload; `src/farmbench/engine/observe.ts` `v6ObservationViews` `herdWork` | `herd-work-v6.test.ts` HWD-08 (fresh status/observation name `schedule`; pending blind drench names `run_herd_diagnostic`) |
| HWD-09 | Low | Implemented and verified | `src/farmbench/engine/livestock-welfare.ts` `WelfareReport.bodyConditionScore` and neutral-at-3 condition adjustment | `herd-work-v6.test.ts` HWD-09 (score 1 < 3 < 5; score 3 equals the legacy default) |
| HWD-10 | Low | Implemented and verified | `src/farmbench/engine/herd-work.ts` `herdFecRecord` + `herdWorkAlerts` stale-FEC alert; tool `derivedFec` now shares `herdFecRecord` | `herd-work-v6.test.ts` HWD-10 (old FEC + pending drench raises `herdwork:fec-stale:H-001`; fresh/absent FEC does not) |
| HWD-11 | Low | Implemented and verified | `src/farmbench/engine/herd-work.ts` `postHerdWorkSessionCost` now uses `payOrAccrue` (shortfall accrues to `accounts_payable`, never negative cash) | `herd-work-v6.test.ts` HWD-11 (drained cash leaves cash at 0 and adds 1,500 to accounts payable) |
| HWD-12 | Low | Implemented and verified | `src/farmbench/engine/observe.ts` `v6ObservationViews` `herdWork.sessions` includes optional `workOrderId` | `herd-work-v6.test.ts` HWD-12 (observation matches status work order id; legacy session omits the key) |

### Resolved items re-verified

| Id | Status | Evidence |
|---|---|---|
| HW-01 | Re-verified resolved | `scheduleHerdWorkDay` creates the proposed `herd_work` order and returns `activationPath: 'activate_work_order'`; `activateHerdWorkOrder` binds an operator |
| HW-02 | Re-verified resolved | caller `skill` is collected into `ignoredArgs` on success and refusal |
| HW-04 | Re-verified resolved | `feedHazardLotNotice` called from `livestock-tick.ts#advanceHerdForTick` |
| HW-05 | Re-verified resolved | species `DEFAULT_CULL_WEIGHT_KG`; `vaccineEfficacy` re-export; `advanceHerdWorkNight` called from `labor-system.ts` |
| HWD-05 | Re-verified resolved | `pruneCompletedHerdSessions` keeps completing musters bounded; session-cap test passes |

### Intentional behavior changes

- `manage_herd_work` completion payloads now report `costCents` as the full
  posted session cost plus overtime, with the components available as
  `sessionCostCents` and `overtimeCents`.
- `manage_herd_work` gains a priced `restock_vaccine` action and a
  `vaccineRecovery` status block. A shortfall on any herd-work settlement now
  accrues to `accounts_payable` instead of driving cash negative.
- `wormer` is now licensed for `layer` and `broiler`; a paddock-free herd's
  persisted `fecEpg` burden is consumed by the tick, and a targeted drench
  clears the standing paddock load as well as the herd FEC.
- Herds with a persisted `conditionScore` other than 3 move the welfare score
  by up to ±5 points; herds without a condition score and score-3 herds keep
  the legacy total.

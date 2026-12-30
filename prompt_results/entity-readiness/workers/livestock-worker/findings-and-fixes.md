# Findings and fixes — livestock worker

Re-derived from the current tree on **2026-12-30**. Every finding is `source-verified`; no
fixed-seed dispatcher probe was run. Prior finding ids (`LW-01..LW-12`) are `historical`
context only — this list is re-derived from the current source and may not map 1:1. Ranked by
the prompt severity scale (Critical / High / Medium / Low).

## LW-01 — High — Night standing-duty completion bypasses care-task cost and the cash gate

**Where:** `src/farmbench/engine/workforce.ts#advanceStandingDuties` (the `status !== 'no_show'
&& duty.herdId !== undefined` block calling `guardedDutyCareTask`, ~lines 885–905), contrasted
with `#runDutyRound` (~lines 620–700).

**What the source does today:** `advanceStandingDuties` calls `guardedDutyCareTask`, which
calls `recordCareTask` (health delta, care timestamp, diagnostics) and `creditCareReserves`,
but it **never calls `pay()`** for `CARE_TASK_SPECS[task].costCents` and **never checks
`state.finance.cashCents`**. `runDutyRound` does both:

```ts
const spec = CARE_TASK_SPECS[duty.task];
if (state.finance.cashCents < spec.costCents) {
  return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
}
...
let next = pay(guarded === null ? state : guarded.state, clock, spec.costCents, ...);
```

So a farm that books daily `vaccinate` (5,000c), `vet` (15,000c), `foot_trim` (3,000c),
`deworm` (1,500c), `dispose` (2,500c) or `shear` (2,000c) standing duties gets the health
effect and the care-ledger stamp from the Night pass with no cash outlay and no cash gate.

**Required gate:** Effective / Settled and durable — "every sale outlet enforces the same
gates" and "money mint" is Critical; this is an economic exploit on the primary loop, ranked
High.

**Fix:** in `advanceStandingDuties`, before applying the care task, look up
`CARE_TASK_SPECS[duty.task].costCents`; if `state.finance.cashCents < costCents`, emit the
`DUTY_UNAVAILABLE` notice with `enablingTool: 'borrow_operating_line'` and treat the duty as
unperformed (do not stamp `lastDone`). Otherwise apply `pay()` exactly as `runDutyRound` does.
Use the same `CARE_EXPENSE_ACCOUNTS` mapping so the ledger account matches the manual path.

**Positive regression:** book a `vaccinate` standing duty on an employed stockperson, advance
one Night tick; expect one balanced ledger entry (debit `veterinary`, credit `cash`) for
`CARE_TASK_SPECS.vaccinate.costCents`.
**Negative regression:** same roster with `cashCents = 0`; expect no ledger entry, no
`lastVet` stamp, `dutyStatus` not advanced, and a `DUTY_UNAVAILABLE` notice with an enabling
tool — never a free health gain.

## LW-02 — High — No PPE/biosecurity or `vet_assistant`/`livestock_safety` certification gate on the duty and care paths

**Where:** `src/farmbench/engine/workforce.ts#careTaskBlocker` (~lines 340–380),
`src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` (`husbandry_task`), and
`src/farmbench/engine/labor-system.ts`.

**What the source does today:** `careTaskBlocker` checks only unknown worker, skill floor,
specialty, and `workerAvailable`. It never checks `worker.certifications`. The health-programme
path does require `vet_assistant` for `vaccinate`/`preg_check`
(`herd-health-programme.ts`: `CERT_REQUIRED`), and `routine-husbandry#stockOperatorQualified`
requires `livestock_safety` or `stockperson`; the roster/duty path does not. There is no PPE or
biosecurity gate for `vaccinate`, `dispose` or `vet` anywhere in `safety.ts` (whose only
livestock-adjacent tasks are spray/CDL/equipment).

**Required gate:** Exposed / Executed / Effective — "biosecurity and PPE gates for
vaccinate/dispose/vet are real" and "certifications ... grant any certs required for
vaccinate/deworm/vet duties".

**Fix:** extend `careTaskBlocker` with a `CERT_REQUIRED_FOR_CARE_TASK` map (e.g. `vaccinate`
and `vet` → `vet_assistant`; `dispose` → `livestock_safety`) and a `ppeStatus`/hygiene check
that returns `PPE_REQUIRED` with `buy_ppe`. Reuse the same `CERT_REQUIRED` code from
`herd-health-programme` so the enforcement points agree.

**Positive regression:** roster a `vaccinate` duty onto a stockperson with
`certifications: []`; expect `CERT_REQUIRED` (or `PPE_REQUIRED`), state unchanged. Add the
cert through `manage_workforce certify`; expect the roster to be accepted.
**Negative regression:** ensure a `vaccinate`/`vet` standing duty can never execute at Night
without the credential/PPE, and that a `dispose` without the biosecurity/PPE gate is refused
before any cash or herd change.

## LW-03 — Medium — `manage_workforce action=run_round` is repeatable without a claim guard and charges cost each call

**Where:** `src/farmbench/engine/workforce.ts#runDutyRound` (~lines 610–645).

**What the source does today:** `runDutyRound` has no `careTaskClaimedThisTick` /
`careTaskClaimedThisDay` / completion-exists guard. Every call pays
`CARE_TASK_SPECS[task].costCents` via `pay()` and appends a completion, while `recordCareTask`
drops the duplicate health/reserve effect for a same-tick/day claim. A caller looping the tool
therefore burns cash for zero care benefit. It also skips
`workerWithinDailyShiftCap` and the phase crew-hour budget that the husbandry path enforces.

**Required gate:** Effective / Repeatable and economical — "guard paths fail safely" and "the
second cycle remains economical".

**Fix:** guard the round with `careTaskClaimedThisTick` (mirroring `husbandry_task`) before
paying, or convert a repeat into an idempotent no-op returning `PRECONDITION_FAILED`; also add
`workerWithinDailyShiftCap` to the gate.

**Positive regression:** call `run_round` twice for the same duty in one tick; expect the
second call refused with no ledger entry and only one completion record.
**Negative regression:** after a completed `vaccinate` round, `recordCareTask` must not
compound health and the ledger must have exactly one `veterinary` debit.

## LW-04 — Medium — roster accepts care tasks outside the documented standing-duty set

**Where:** `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` (`roster` branch:
`if (!isCareTask(task)) ...`).

**What the source does today:** `isCareTask` admits the full `CARE_TASKS` list, which includes
`pen_cleaning`, `milking`, `tank_check`, `breeding` and `pond`, beyond the documented 11
(feed, water, bedding, clean, vaccinate, deworm, foot_trim, shear, inspect, dispose, vet).
`setStandingDuty` then accepts those as rosters (e.g. a daily `pond` duty).

**Required gate:** Exposed — "schema admits every handler action ... no schema drift".

**Fix:** publish a closed `STANDING_DUTY_TASKS` set (the 11) and validate
`roster` against it (leave `isCareTask` for `husbandry_task`).

**Positive regression:** `manage_workforce action=roster task=pond` returns `VALIDATION_ERROR`
listing the allowed set.
**Negative regression:** all 11 documented duties continue to roster and complete.

## LW-05 — Medium — `night_work` exposure is not gated by installed lights

**Where:** `src/farmbench/engine/labor-system.ts` (~line 611) and
`src/farmbench/engine/work-windows.ts#workWindowGateForOrder`.

**What the source does today:** `workWindowGateForOrder(state, 'night_work')` routes through
`workWindowOperationForOrder` to `'outdoor'`, so night chores are refused only by smoke ≥ 55
or lightning. `capacityResourcesForState.nightLights` (the published light availability) is
consumed only by `phaseCapacity`'s Night field-hours computation, never by the night chore
gate or the muster-day task path. A farm with no installed lights still books and completes
`night_check`/`lambing_watch` and accrues full `nightWorkExposure` fatigue.

**Required gate:** Reachable — "no hidden state or caller-forged values" / "active-domain and
opening-state prerequisites".

**Fix:** add a `night_work` branch in `workWindowGateForOrder` (or a dedicated helper) that
returns `NIGHT_LIGHTS_REQUIRED` with `enablingTool: 'buy_machine'` when
`nightLightsForState(state)` is false.

**Positive regression:** with a working light asset installed, `assign_task kind=night_check`
succeeds; without one, it is refused with the enabling tool and no exposure is written.
**Negative regression:** the smoke/lightning (`outdoor`) refusals still apply on top.

## LW-06 — Medium — Partial ration lot passes the feed prerequisite but silently credits nothing

**Where:** `src/farmbench/engine/workforce.ts#guardedDutyCareTask` (feed branch) and
`src/farmbench/engine/care.ts#creditCareReserves` (feed branch).

**What the source does today:** `guardedDutyCareTask` accepts any `kg` ration lot with
`quantity > 0`; it then calls `recordCareTask` (stamps `lastFed`, adds +0.5 health) and
`creditCareReserves`. `creditCareReserves` returns the state **unchanged** when
`lot.quantity < wantKg`, so `feedReserveKg` stays at 0 while the herd is recorded as fed.
The same pattern exists in the `husbandry_task` feed path.

**Required gate:** Effective — "the intended production ... variable changes; dependent reads
consume persisted truth".

**Fix:** have `guardedDutyCareTask` (and the `husbandry_task` feed path) require the selected
lot to cover the day's kg before `recordCareTask`, returning `PREREQUISITE` with
`enablingTool: 'order_input'` otherwise (or credit a partial tonnage and stamp proportionally).

**Positive regression:** a ration lot with less than one day's kg returns `PREREQUISITE` and
`feedReserveKg` is unchanged; the same call with enough kg raises `feedReserveKg`.
**Negative regression:** a `feed` duty may never stamp `lastFed` while `feedReserveKg` remains
zero.

## LW-07 — Low — `get_hire_market` publishes wage asks above the chosen role band

**Where:** `src/farmbench/tools/registry/labor.ts#laborToolEntries` (`get_hire_market`,
~line 883).

**What the source does today:** `hireMarketCandidate` computes `baseWage = 1500 + skill * 600`
and multiplies by the surge and reliability upcharge, so a peak-season strong candidate can
exceed the `livestock` band max (2,800c). `hire_worker` clamps the ask back to the band (via
`clampToBand`) and rejects an explicit out-of-band wage, but `get_hire_market` returns the raw
`candidate.wageAskCents`, which the agent cannot actually transact.

**Required gate:** Observable and recoverable — "rejection codes are specific ... no hidden
state".

**Fix:** clamp each published candidate's `wageAskCents` to the band for its role, or publish
`wageBand: { min, max }` alongside the ask.

**Positive regression:** for every published candidate, `wageAskCents` lies inside the
`livestock` band; an agent that copies the ask into `hire_worker` gets `OK`, not
`WAGE_OUT_OF_BAND`.
**Negative regression:** a deliberately out-of-band explicit `hourlyWageCents` is still
rejected.

## Fix order

1. **LW-01** (High) — close the free night health-duty exploit before any economic result is
   trusted.
2. **LW-02** (High) — add the certification/PPE/biosecurity gate to the shared care-task
   blocker.
3. **LW-03, LW-04, LW-05, LW-06** (Medium) — guard, scope, lights and feed prerequisites.
4. **LW-07** (Low) — publish the band ceiling on the hire-market readout.

## Note on prior ids

The prompt's current-implementation note said `LW-01..LW-12` were still open in the matching
audit, led by LW-01 (Night standing-duty rounds bypass care-task cost and domain settlement).
That lead item is re-confirmed here as this report's **LW-01**. The remaining prior ids were
not carried forward verbatim; this list is re-derived from today's source.

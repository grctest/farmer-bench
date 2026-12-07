# Findings and fixes — herd-work-day farmer

Ranked by severity. Counts: **Critical 0 · High 0 · Medium 4 · Low 4.**

The muster tools dispatch to real engine mutations; the findings are a missing scheduler binding, silent argument drops, a cold-chain disconnect and a non-recoverable fridge penalty. All source-verified; none runtime-probed.

---

## HW-01 — Scheduling posts the fee but creates no work order or activation path

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay` (`:283-314`).
- **Why:** The handler debits `labor` and credits `cash`, then appends a `HerdWorkSession` to `herdWork.sessions`. Nothing creates a scheduler order, reserves crew hours, or binds the operator; completion is only a later manual `manage_herd_work` call. The cost is sunk even if the session is never completed, and there is no cancel/refund action. (This is the open HW-01 in the prompt.)
- **Fix:** Either route the session through the scheduler as a real work order (with `herdWorkPhaseHours` as capacity and an operator binding) and refund/cancel on abandonment, or refund the fee when a session is cancelled and state explicitly in the tool description that booking is a paid muster record, not capacity.
- **Positive regression:** Schedule a weigh session, never complete it, cancel → fee refunded and no capacity consumed.
- **Negative regression:** Completed session still charges exactly once and appears in `status`.

---

## HW-02 — A caller `skill` is ignored on success without being echoed

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/herd-work.ts` (`ignoredOperatorArgs`, `:106-109`, returned only in the `OPERATOR_NOT_QUALIFIED` branch `:117-124`).
- **Why:** When the operator is qualified, the success branches (`schedule` `:145-150`, `weigh` `:156-161`, `trim` `:168-173`) omit `ignoredArgs`, so an agent that supplied `skill` believes it influenced the outcome. Only the drench branch echoes FEC-related ignored args (`:190,215`).
- **Fix:** Include `...ignoredOperatorArgs.length ? { ignoredArgs: ignoredOperatorArgs } : {}` in every success payload, or reject a supplied `skill` explicitly.
- **Positive regression:** Qualified operator + `skill: 0.1` → success data contains `ignoredArgs: ['skill']`.
- **Negative regression:** No `skill` supplied → no `ignoredArgs` key.

---

## HW-03 — Cold-chain `vaccineEfficacy` never reaches the disease roll

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (`:1103-1131`) versus `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (`vaccineEfficacy?`, `:204,226-231,277-282`).
- **Why:** The Night caller never passes `vaccineEfficacy`, so fridge excursions cannot lower coverage in the main infection path; `vaccineEfficacy(state)` is read only by `herd-health-programme.ts:333` and the status tool. The persona's central cold-chain edge therefore does not change disease outcomes.
- **Fix:** Pass `vaccineEfficacy(state)` into `advanceHerdDisease` in `advanceHerdForTick`.
- **Positive regression:** Several fridge excursions → higher seeded infection probability than a cold chain for the same vaccinations.
- **Negative regression:** Zero excursions → efficacy 1, identical seeded draw.

---

## HW-04 — Fridge excursions are permanent and unrecoverable

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/herd-work.ts#checkVaccineFridge` (`:559-581`) and `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` (`:6-9`).
- **Why:** `fridgeExcursions` only increments; `vaccineEfficacy = max(0, 1 - excursions*0.1)` never recovers, and there is no `manage_fridge` repair/reset action or restock path. Restoring power stops further loss but leaves the herd permanently at reduced efficacy. The prompt asks how the agent recovers power; power recovery exists, efficacy recovery does not.
- **Fix:** Add a paid repair/restock action (or let a sustained powered period decay excursions toward zero) and expose the enabling tool in the fridge alert.
- **Positive regression:** After an outage and a paid fridge service, efficacy returns to 1.
- **Negative regression:** Without service, efficacy stays reduced.

---

## HW-05 — A weigh session cannot seed a BCS buffer that was never started

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/herd-work.ts#runWeighSession` (`:354-364`) with `src/farmbench/engine/livestock-depth.ts#nextBcsHistory` (`:149-162`).
- **Why:** `nextBcsHistory` returns `undefined` unless `history !== undefined`. The comment says a muster "seeds or refreshes" the trend, but an untracked herd stays untracked; only `track_condition mode=start` can seed it.
- **Fix:** When `conditionScoreHistory` is undefined, seed `[score]` from the weigh session; keep the 14-entry cap.
- **Positive regression:** Untracked herd + weigh → a one-entry history is created.
- **Negative regression:** Tracked herd still appends and caps at 14.

---

## HW-06 — Booking fee is non-refundable and sessions cannot be cancelled

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay` (`:283-314`) and `tools/registry/herd-work.ts` (no `cancel` action).
- **Why:** The fee posts at booking; there is no `cancel` action, so an agent that books and cannot complete a session (capacity, withdrawal, herd sold) has no recovery. This is agent friction on top of HW-01.
- **Fix:** Add `action=cancel` that refunds the unspent fee and removes an incomplete session.
- **Positive regression:** Cancel an incomplete session → cash restored and it disappears from status.
- **Negative regression:** A completed session cannot be cancelled or refunded.

---

## HW-07 — Drench treatment is recorded whole-herd with no individual scope

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/herd-work.ts#runDrenchDecision` (`:506-514`).
- **Why:** `recordTreatment(..., undefined, sessionId)` passes no `animalIds`, so `checkLivestockSaleAllowed`/`saleGateForHerd` block every animal in the herd for the full withdrawal even if the drench targeted one cohort. The weigh path supports an animal scope but the drench path does not expose it.
- **Fix:** Accept `animalIds` on the drench action and pass them into `recordTreatment`, matching the per-head attribution cap used elsewhere.
- **Positive regression:** Drench a subset → only those animals' lots are withdrawal-blocked.
- **Negative regression:** Whole-herd drench still blocks all animals.

---

## HW-08 — Prompt-named design documents are absent

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md` do not exist.
- **Why:** Following the read list literally yields missing paths; archive copies are historical.
- **Fix:** Restore current docs under `lat.md/` or update the reference list.
- **Positive regression:** Every named path resolves.
- **Negative regression:** A link checker flags the missing path.

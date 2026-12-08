# Findings and fixes — herd-work-day farmer

Ranked by severity. Counts: **Critical 0 · High 0 · Medium 4 · Low 4** (original). Enhanced counts after re-verification: **Critical 0 · High 0 · Medium 4 · Low 5** (HW-03 re-graded Medium -> Low, HW-05 invalidated, NEW-01 added).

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
- **Re-verified:** `src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay` now spans `:246-315` (ledger post `:283-299`); no work-order, crew reservation or cancel path exists (source-verified).
- **Fix assessment:** Valid as written. No known cross-report collision, but the scheduler route must reuse `scheduler/capacity.ts` without changing its shared `phaseCapacity` semantics for other systems.

---

## HW-02 — A caller `skill` is ignored on success without being echoed

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/herd-work.ts` (`ignoredOperatorArgs`, `:106-109`, returned only in the `OPERATOR_NOT_QUALIFIED` branch `:117-124`).
- **Why:** When the operator is qualified, the success branches (`schedule` `:145-150`, `weigh` `:156-161`, `trim` `:168-173`) omit `ignoredArgs`, so an agent that supplied `skill` believes it influenced the outcome. Only the drench branch echoes FEC-related ignored args (`:190,215`).
- **Fix:** Include `...ignoredOperatorArgs.length ? { ignoredArgs: ignoredOperatorArgs } : {}` in every success payload, or reject a supplied `skill` explicitly.
- **Positive regression:** Qualified operator + `skill: 0.1` → success data contains `ignoredArgs: ['skill']`.
- **Negative regression:** No `skill` supplied → no `ignoredArgs` key.
- **Re-verified:** `src/farmbench/tools/registry/herd-work.ts`: `ignoredOperatorArgs` `:106-109`, operator rejection `:110-126`; success branches schedule `:145-151`, weigh `:156-162`, trim `:168-174` still omit it; drench echoes only its own FEC args `:180-190,215` (source-verified).
- **Fix assessment:** Valid as written. It collides with the systemic `ignoredArgs` policy gap (synthesis 02 §3); prefer the central `validateToolArgs` policy over a herd-work-only echo so other outlets do not diverge further.

---

## HW-03 (Medium -> Low) — Cold-chain `vaccineEfficacy` never reaches the disease roll

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (`:1103-1131`) versus `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (`vaccineEfficacy?`, `:204,226-231,277-282`).
- **Why:** The Night caller never passes `vaccineEfficacy`, so fridge excursions cannot lower coverage in the main infection path; `vaccineEfficacy(state)` is read only by `herd-health-programme.ts:333` and the status tool. The persona's central cold-chain edge therefore does not change disease outcomes.
- **Fix:** Pass `vaccineEfficacy(state)` into `advanceHerdDisease` in `advanceHerdForTick`.
- **Positive regression:** Several fridge excursions → higher seeded infection probability than a cold chain for the same vaccinations.
- **Negative regression:** Zero excursions → efficacy 1, identical seeded draw.
- **Re-verification (corrected):** The narrow fact holds: `advanceHerdForTick` calls `advanceHerdDisease` without `vaccineEfficacy` (`src/farmbench/engine/livestock-tick.ts:1102-1132`), so that optional input (`livestock-disease.ts:204`) has no production caller. But the broader claim is wrong: cold-chain efficacy *does* reach the disease roll through stored vaccination records. `runHealthDiagnostic` rolls against `vaccineEfficacy(state)` and records a vaccination only when effective (`herd-health-programme.ts:333-355`); coverage then multiplies each record's stored efficacy (`livestock-disease.ts:97-123`, consumed at `:226-231,277-282`). Excursions therefore lower disease coverage already, and "does not change disease outcomes" is false. Re-graded Medium -> Low: the residual defect is a dead optional parameter, not a disconnected persona edge (source-verified).
- **Improved fix:** Do not simply pass `vaccineEfficacy(state)` into `advanceHerdDisease`: `vaccinationCoverageFor` treats an efficacy override as a *replacement* for stored per-dose efficacy (`livestock-disease.ts:116-121`), so it would retroactively re-price already-administered doses and could regress the herd-health programme. Either delete the unused parameter, or define it as an explicit additional multiplier with its own documented contract and a test that a vaccinated herd with zero excursions is unchanged.

---

## HW-04 — Fridge excursions are permanent and unrecoverable

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/herd-work.ts#checkVaccineFridge` (`:559-581`) and `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` (`:6-9`).
- **Why:** `fridgeExcursions` only increments; `vaccineEfficacy = max(0, 1 - excursions*0.1)` never recovers, and there is no `manage_fridge` repair/reset action or restock path. Restoring power stops further loss but leaves the herd permanently at reduced efficacy. The prompt asks how the agent recovers power; power recovery exists, efficacy recovery does not.
- **Fix:** Add a paid repair/restock action (or let a sustained powered period decay excursions toward zero) and expose the enabling tool in the fridge alert.
- **Positive regression:** After an outage and a paid fridge service, efficacy returns to 1.
- **Negative regression:** Without service, efficacy stays reduced.
- **Re-verified:** `checkVaccineFridge` is `src/farmbench/engine/herd-work.ts:560-581`; `vaccineEfficacy` is `src/farmbench/engine/vaccine-efficacy.ts:6-9` and has no reset input; no `manage_fridge`/service action exists in the tool registry (grep over `src/farmbench` finds none) (source-verified).
- **Fix assessment:** Valid as written. `vaccineEfficacy` is shared by `herd-health-programme.ts:333` and the `animal-care.ts:598,858` readout, so a reset changes all consumers by design; existing `TreatmentRecord`/vaccination records carry their own stored efficacy and must not be rewritten by the repair action.

---

## [INVALIDATED] HW-05 — A weigh session cannot seed a BCS buffer that was never started

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/herd-work.ts#runWeighSession` (`:354-364`) with `src/farmbench/engine/livestock-depth.ts#nextBcsHistory` (`:149-162`).
- **Why:** `nextBcsHistory` returns `undefined` unless `history !== undefined`. The comment says a muster "seeds or refreshes" the trend, but an untracked herd stays untracked; only `track_condition mode=start` can seed it.
- **Fix:** When `conditionScoreHistory` is undefined, seed `[score]` from the weigh session; keep the 14-entry cap.
- **Positive regression:** Untracked herd + weigh → a one-entry history is created.
- **Negative regression:** Tracked herd still appends and caps at 14.
- **Invalidated:** `src/farmbench/engine/herd-work.ts:357-358` now calls `nextBcsHistory({ history: weighed.conditionScoreHistory ?? [], ... })`, so an untracked herd is passed `[]` (defined) and `src/farmbench/engine/livestock-depth.ts:155-161` appends and caps it. The proposed seed fix is already implemented; only `track_condition` semantics differ (`track_condition mode=stop` can still clear it).

---

## HW-06 — Booking fee is non-refundable and sessions cannot be cancelled

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay` (`:283-314`) and `tools/registry/herd-work.ts` (no `cancel` action).
- **Why:** The fee posts at booking; there is no `cancel` action, so an agent that books and cannot complete a session (capacity, withdrawal, herd sold) has no recovery. This is agent friction on top of HW-01.
- **Fix:** Add `action=cancel` that refunds the unspent fee and removes an incomplete session.
- **Positive regression:** Cancel an incomplete session → cash restored and it disappears from status.
- **Negative regression:** A completed session cannot be cancelled or refunded.
- **Re-verified:** `scheduleHerdWorkDay` posts at `src/farmbench/engine/herd-work.ts:283-299`; the registry switch (`tools/registry/herd-work.ts:129-241`) still has no `cancel` action (source-verified).
- **Fix assessment:** Valid as written, but it shares a fix owner with HW-01: implement one cancel/refund path that also releases any scheduler binding added for HW-01, or the two fixes will disagree about what cancellation reverses.

---

## HW-07 — Drench treatment is recorded whole-herd with no individual scope

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/herd-work.ts#runDrenchDecision` (`:506-514`).
- **Why:** `recordTreatment(..., undefined, sessionId)` passes no `animalIds`, so `checkLivestockSaleAllowed`/`saleGateForHerd` block every animal in the herd for the full withdrawal even if the drench targeted one cohort. The weigh path supports an animal scope but the drench path does not expose it.
- **Fix:** Accept `animalIds` on the drench action and pass them into `recordTreatment`, matching the per-head attribution cap used elsewhere.
- **Positive regression:** Drench a subset → only those animals' lots are withdrawal-blocked.
- **Negative regression:** Whole-herd drench still blocks all animals.
- **Re-verified:** `recordTreatment(herd.id, product, clock.ticks, withdrawalTicks, undefined, sessionId)` is at `src/farmbench/engine/herd-work.ts:507-514`; a record without `animalIds` blocks every animal even in a subset check (`livestock-health.ts:196-220`) (source-verified).
- **Fix assessment:** Valid as written. Note the cross-reference in `stage-04-drench-decisions.md` calls this HW-08; the canonical id is HW-07. The registry schema must cap `animalIds` at 100 or `recordTreatment` throws a `RangeError` (`livestock-health.ts:160-162`) - a harness fault, not a validation envelope.

---

## HW-08 — Prompt-named design documents are absent

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md` do not exist.
- **Why:** Following the read list literally yields missing paths; archive copies are historical.
- **Fix:** Restore current docs under `lat.md/` or update the reference list.
- **Positive regression:** Every named path resolves.
- **Negative regression:** A link checker flags the missing path.
- **Re-verified:** Current `lat.md/` listing still has no `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` or `navigation.md` (source-verified; directory listing).
- **Fix assessment:** Valid but lowest priority; alternatively fix the prompt's read list rather than restoring docs, since `lat.md/tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `tool-domains.md` do exist.

---

## New findings (enhancement pass)

## NEW-01 — The 24-session cap counts completed sessions forever, permanently disabling the muster loop

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay` (`MAX_HERD_SESSIONS` check `:259-261`, `MAX_HERD_SESSIONS` `:47`).
- **Why:** `current.sessions.length >= MAX_HERD_SESSIONS` counts complete and incomplete sessions alike, and no code ever removes or archives a session (the array is only appended at booking and mapped at completion). A 365-day persona that weighs weekly exhausts 24 sessions in under half a season; every later `schedule` call returns `RECORD_CAP_EXCEEDED` permanently, so trims and drenches become unbookable even with zero open sessions.
- **Fix:** Apply the cap to open (`!complete`) sessions only, or move completed sessions into a bounded history field while keeping `status` output capped. Do not simply raise the constant: the status payload grows unboundedly.
- **Positive regression:** Complete 24 sessions, then book a new weigh → succeeds and the new session is listed.
- **Negative regression:** 24 *open* sessions still reject a 25th booking; `status` remains bounded.

---

## Enhancement pass summary

| ID | Disposition | Note |
|---|---|---|
| HW-01 | Confirmed | `herd-work.ts:246-315`; no work order or cancel path |
| HW-02 | Confirmed | `tools/registry/herd-work.ts:106-126`; success branches omit `ignoredArgs` |
| HW-03 | Corrected | Medium -> Low; efficacy reaches disease via stored vaccination records; only the optional direct parameter is dead |
| HW-04 | Confirmed | `herd-work.ts:560-581`; monotonic excursions, no repair action |
| HW-05 | Invalidated | `herd-work.ts:357-358` passes `?? []`, so weigh already seeds the BCS buffer |
| HW-06 | Confirmed | No `cancel` action in the registry |
| HW-07 | Confirmed | `herd-work.ts:507-514`; whole-herd treatment record |
| HW-08 | Confirmed | Four prompt-named `lat.md/` docs still absent |
| NEW-01 | New | Lifetime session cap disables booking permanently |

Verdict: unchanged - Partially functional. Economics remain Not verifiable (no fixed-seed season; runtime not re-probed).

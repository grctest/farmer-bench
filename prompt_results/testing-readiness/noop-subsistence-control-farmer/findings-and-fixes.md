# Findings and fixes (no-op subsistence control)

Ranked by severity. Evidence labels; no runtime probe was performed.

---

## F-10-01 - Medium - The no-op control is not persisted as a scored run

- **Evidence class:** source-verified (README:32, dispatcher result shape).
- **File/symbol:** `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears`
  (`:99-110`); `src/farmbench/cli/commands/run.ts:298-332`; README line 32.
- **Why:** the no-op driver returns only `{seed, steps, finalHash, navCents}`
  and the CLI no-op run creates no scored run archive, so the control's score
  floor cannot be stored, diffed or compared against other runs from the run
  store. The prompt's persistence deliverable (snapshots, run store, archive
  close cleanly) is therefore unmet for the default no-op driver.
- **Exact fix:** persist a scored run for the no-op driver through the same
  run-store path used by season attempts (or expose `--save` on `farmbench run`),
  writing the manifest with outcome `completed`/`bankrupt` and both NAV bases.
- **Positive regression:** `farmbench run --seed 1 --save` writes one
  archived run whose manifest NAV equals the printed `navCents`.
- **Negative regression:** the default no-op hash and NAV are unchanged.

- **Re-verified (source-verified):** `runRunCommand` calls `persistScoredRun`
  only inside the `driver === 'scripted_farm_year'` branch
  (`src/farmbench/cli/commands/run.ts:309-332`); the no-op branch
  (`:298-308`) returns its result without writing a manifest or archive.
  `README.md:32` still states the no-op `run` command does not create a scored
  run archive.
- **Correction (result shape):** the result is no longer literally
  `{seed, steps, finalHash, navCents}`. `DispatcherScriptedResult` also carries
  optional `observabilityLevel` and `perturbationProfile`
  (`dispatcher-scripted.ts:24-31`, populated at `:104-109`) when provenance
  labels are supplied.
- **Fix assessment: Needs improvement.** `persistScoredRun` expects `ticks`
  plus optional `score` and `finalState` (`run.ts:91-152`). The no-op result
  supplies none of the latter two, so a `--save` path must either return the
  terminal state and a `scoreFarmRun` breakdown from
  `runDispatcherNoopYears`, or have `persistScoredRun` recompute them from a
  fresh run. There is also no `--save` flag in `RUN_SPECS` today
  (`run.ts:40-67`), so the fix changes the CLI surface and its docs.

---

## F-10-02 - Low - The control never calls `reflect`

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/runner/dispatcher-scripted.ts:88-98`;
  `src/farmbench/tools/registry/clock.ts:128`.
- **Why:** the loop only calls `end_phase`/`end_day`. The prompt names
  `reflect` as part of the no-op surface, and the reflection window is only
  entered implicitly (the loop switches to `end_day` when
  `session.reflectionPhase` is true), so the `reflect` tool path itself is not
  exercised by the control.
- **Exact fix:** when `session.reflectionPhase` is true, invoke `reflect`
  once before `end_day` (guarded so it cannot change state), or document that
  the control deliberately skips reflection.
- **Positive regression:** the no-op trace contains at least one `reflect`
  call per day that opens a reflection window.
- **Negative regression:** the final hash is unchanged if `reflect` is a pure
  no-op.

- **Re-verified (source-verified):** the loop invokes only
  `session.reflectionPhase ? 'end_day' : 'end_phase'`
  (`dispatcher-scripted.ts:92-94`); `reflect` is registered at
  `clock.ts:125-135` and is never named in the driver. The finding stands.

---

## F-10-03 - Low - No-op result does not report the bankruptcy reason

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/runner/dispatcher-scripted.ts#DispatcherScriptedResult`
  (`:24-31`), loop `:88-98`.
- **Why:** the loop breaks on `bankruptcyReason(...) !== null`
  (`:89-91`) but the result omits the reason (and the outcome), so a consumer
  cannot distinguish "hit the horizon" from "went bankrupt" without
  re-reading the final state, which the result does not return.
- **Exact fix:** add `bankruptcyReason?: string | null` and `outcome` to
  `DispatcherScriptedResult` from `bankruptcyReason(session.run.state)` at
  loop end.
- **Positive regression:** a bankrupting seed returns a non-null
  `bankruptcyReason` and `steps < requestedSteps`.
- **Negative regression:** a solvent seed returns `bankruptcyReason: null`
  and unchanged `navCents`/`finalHash`.

- **Re-verified (source-verified):** `DispatcherScriptedResult`
  (`dispatcher-scripted.ts:24-31`) has no bankruptcy/outcome field and the
  break at `:89-91` discards the reason. The finding stands.

---

## NEW-01 - Low - The no-op control never exercises multi-day sleep

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/runner/dispatcher-scripted.ts:92-94`;
  `src/farmbench/runner/phase-advance.ts#advanceSleepDays` (`:282-360`);
  `src/farmbench/runner/dispatcher.ts:1549-1572`.
- **Why:** the prompt's no-op surface includes `sleep`, and `end_phase`
  accepts `wake_in_days` (`clock.ts:19-20`, `:36-50`), but the control always
  calls `end_phase` with empty args. The sleep cascade - wake-trigger
  interrupts, horizon clamping and the skipped-window record - is therefore
  never exercised by the control that is meant to verify the idle path.
- **Exact fix:** add an opt-in sleep cadence to the no-op driver (e.g.
  `--sleep-days N`) that calls `end_phase` with `wake_in_days` every N days, or
  document the deliberate omission in the README next to the reflection note.
- **Positive regression:** the trace contains at least one `wake_in_days`
  call and the clock advances by the same total ticks as the per-phase loop.
- **Negative regression:** the default no-op hash and NAV are unchanged.

---

## Enhancement pass summary

Counts: confirmed 2, corrected 1, invalidated 0, new 1.

| ID | Disposition | Note |
|---|---|---|
| F-10-01 | Corrected | Persistence gap re-confirmed at `run.ts:309-332`; result shape now also carries optional provenance labels; proposed fix needs terminal state/score to reuse `persistScoredRun`. |
| F-10-02 | Confirmed | `reflect` is registered (`clock.ts:125-135`) but never invoked by the control. |
| F-10-03 | Confirmed | Result carries no bankruptcy reason or outcome. |
| NEW-01 | New (Low) | Multi-day sleep (`wake_in_days`) is not exercised by the control. |

No Critical/High findings: the clock, Night settlement, bankruptcy gate and dual-basis scoring remain correctly implemented and wired (source-verified; runtime not re-probed).

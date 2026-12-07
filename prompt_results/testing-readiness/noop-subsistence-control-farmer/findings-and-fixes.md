# Findings and fixes (no-op subsistence control)

Ranked by severity. Evidence labels; no runtime probe was performed.

---

## F-10-01 - Medium - The no-op control is not persisted as a scored run

- **Evidence class:** source-verified (README:32, dispatcher result shape).
- **File/symbol:** `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears`
  (`:99-110`); README line 32.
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

---

No Critical or High findings: the control's clock, Night settlement,
bankruptcy gate and dual-basis scoring are correctly implemented and wired.

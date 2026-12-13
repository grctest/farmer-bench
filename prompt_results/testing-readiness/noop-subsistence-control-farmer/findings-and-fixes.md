# Findings and fixes

Ranked by severity. All findings are source-verified with no runtime probe.
Summary: 0 High, 0 Medium, 4 Low. The control path itself is sound; the
findings are about what it fails to expose or exercise.

---

## N-10-01 - Low - The no-op result envelope drops NAV basis, outcome and bankruptcy reason

**Area:** reporting / bankruptcy consistency.

**Evidence:** `src/farmbench/runner/dispatcher-scripted.ts:99-110` returns only
`seed`, `steps`, `finalHash` and `navCents`. The loop breaks on bankruptcy
(89-91), and `snapshot` knows the basis (`navBasis` in
`src/farmbench/engine/facade.ts:435-443`) but the result discards it. A
bankrupt no-op and a completed no-op are therefore indistinguishable in the
CLI JSON except by a lower NAV and a `steps` value below the request.

**Why it matters:** the three readers of `bankruptcyReason` agree, but the
no-op control's own output hides the reason, which makes the control weaker
evidence than it could be.

**Exact fix:** extend `DispatcherScriptedResult`
(`src/farmbench/runner/dispatcher-scripted.ts`) with
`navBasis: 'holding' | 'forced'`, `outcome: 'completed' | 'bankrupt'` and
`bankruptcyReason: string | null`, populated from
`snapshot(session.run)` and `bankruptcyReason(session.run.state)` just before
return.

**Regression scenarios:**
- Positive: a multi-year no-op that goes bankrupt prints
  `outcome: bankrupt`, the reason string and `navBasis: forced`.
- Negative: a solvent one-year no-op prints `completed`, `null`, `holding`, and
  its `navCents` is unchanged.

---

## N-10-02 - Low - The no-op control never exercises persistence

**Area:** persistence.

**Evidence:** `src/farmbench/cli/commands/run.ts:295-320` persists only the
scripted driver; the no-op session is built without a run store
(`dispatcher-scripted.ts:74-81`) and never commits a phase. The play session
(`src/farmbench/runner/play.ts`) is also in-memory.

**Why it matters:** one of the prompt's stated control goals - "snapshots, run
store and archive close cleanly" - cannot be observed from this control at all.

**Exact fix:** add an opt-in `persist` flag (or a separate integration control)
that runs the no-op through `persistScoredRun` (or commits each phase through
`commitSessionPhase`) into a managed run directory, then verifies the archive
with `verifyRunArchiveManifest`. Keep the default ephemeral so golden output is
unchanged.

**Regression scenarios:**
- Positive: `farmbench run --persist --seed 1` produces a verifiable archive
  and a manifest whose state hash equals `finalHash`.
- Negative: without the flag, stdout is byte-identical to today.

---

## N-10-03 - Low - `reflect` and multi-day sleep are never exercised by the control

**Area:** clock tool coverage.

**Evidence:** `runDispatcherNoopYears` only calls `end_phase`/`end_day`
(`dispatcher-scripted.ts:92-94`). `reflect` (order 80, phase `R`) and
`wake_in_days` parsing (`src/farmbench/tools/registry/clock.ts:36-65`;
`runner/phase-controller.ts#parseSleepRequest`) have no no-op coverage.

**Why it matters:** a regression in reflection-window or sleep cascade handling
would not be caught by the baseline control.

**Exact fix:** add a control variant that alternates
`end_phase {reflect: true}` in the evening, one `reflect`, and
`end_phase {wake_in_days: 3, interrupt: 'none'}`, asserting the resulting tick
count and that no phase is skipped without a commit.

**Regression scenarios:**
- Positive: the variant advances exactly the requested days and the reflection
  round is consumed once.
- Negative: the existing no-op loop's hash chain is unchanged.

---

## N-10-04 - Low - Committed reference artifact still labels the run `ruleset: "standard"`

**Area:** comparability / documentation.

**Evidence:** `docs/reference/scripted-year-baseline.json:5` says
`"ruleset": "standard"`, while `src/farmbench/engine/run-config.ts#resolveRunConfig`
always resolves `realism_v1` (`lat.md/architecture.md` Rulesets and
comparability). `scripts/check-reference-year.ts` recomputes NAVs, profits,
lot counts, profitability and hashes; the label is not a checked hash input, so
this is documentation drift, not a hidden divergence.

**Why it matters:** readers can mistake the artifact for a pre-realism run.
Per the guardrails the fixture must not be edited to hide anything.

**Exact fix:** record the legacy label in the artifact's surrounding docs (or
have `reference-year.ts` emit the resolved ruleset at the next reviewed
regeneration) and state explicitly that hashes are unchanged by the label.

**Regression scenarios:**
- Positive: the artifact and checker agree on the resolved ruleset id after a
  reviewed regeneration, with all attempt hashes identical.
- Negative: no NAV, profit or hash field changes.

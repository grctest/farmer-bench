# Stage 8 — Evidence and settlement

**Verdict: FAIL.** The drift check is honest but produces only console output; neither `scripts/validity-gates.ts` nor `scripts/release.ts` consumes a reference-year gating status.

**Doc intent.** Prompt: "does the reference-year drift verdict surface as a gating status in `scripts/validity-gates.ts` / `scripts/release.ts#runReleaseWorkflow`, or only as console output from `scripts/check-reference-year.ts`?"

**Source-verified.** `check-reference-year.ts:220-229` prints and `process.exit(1)`; it exports no verdict object. `scripts/validity-gates.ts` imports `evaluateRecomputedBaselineReleaseGate` (`:5-8`) and reports `baselineGate` (`:191-225`), not reference-year drift. `scripts/release.ts#RELEASE_COMMANDS` (`:30-55`) omits `reference:check`. `package.json:15` includes `reference:check` in the aggregate `check`, so drift would fail `bun run check` but not `bun run release`. `ReferencePolicyEvidence` (`gates.ts:113-117`) is hand-supplied and checks only ticks/finite NAV/viable (`:426-439`), not drift. No tool exposes the verdict.

**Runtime-probed.** Not executed (bun absent; Node import fails on `bun:` specifiers). This is a source-verified wiring gap.

**Agent impact.** A drifted reference could ship through release/publish even though `check` would catch it; the agent cannot see a pass/fail status through tools.

**Fix.** Add `reference:check` to `RELEASE_COMMANDS` and/or emit a machine-readable verdict consumed by the validity gate (F-03-01/F-03-02).

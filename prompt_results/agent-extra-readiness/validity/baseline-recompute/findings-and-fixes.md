# Findings and fixes — baseline recompute

**Verdict:** PARTIAL — 5 open findings (2 High, 2 Medium, 1 Low); 4 stale findings resolved.

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe. **[S]** = source-verified; **[R]** = runtime-probed in this audit (`/tmp/opencode/fb023/`); **[A]** = committed/generated artifact. No source was modified.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Committed sentinel still fails, now on survivalist < cash_out beatability [R] |
| F2 | High | Self-check exits 0 with V1-V5/V8 missing when baseline flag omitted [R] |
| F3 | Medium | No committed baseline artifact; emitter unwired [A] |
| F4 | Medium | Supplied `outcome` claim not compared to recomputed outcome [S] |
| F5 | Low | No seed/ruleset/engine-version binding in gate input [S] |

---

## F1 — High: Committed sentinel still blocks every release (now a beatability contradiction, not value drift)

**File/symbol:** `src/farmbench/validity/baselines.ts#COMMITTED_BASELINE_GATE_INPUT:110-133 → #evaluateBaselineReleaseGate:226-230 → #evaluateRecomputedBaselineReleaseGate:245-286`.

**Live-caller chain / probe:** `scripts/release.ts#RELEASE_COMMANDS:101-112` → `scripts/validity-gates.ts#runSelfCheck:309-311` / `#runCollection:544` → strict gate → `runLifecycleDriver`.

**Evidence ([R] runtime-probed):** Recomputed values match the sentinel exactly (no `evidence mismatch`), but `cash_out:1 heuristic 15075711c <= baseline 17243161c` keeps `baselineGate.pass:false`; both script paths exit 1.

**Impact:** The only release path cannot pass; no season report can be published through the wired workflow.

**Fix:** Regenerate/reconcile the committed sentinel with the emitter and define whether cash_out is beatability-binding; add `baseline:check` to `check`.

## F2 — High: Self-check reports pass:true with V1-V5/V8 missing (exit 0)

**File/symbol:** `scripts/validity-gates.ts#runSelfCheck:296-328 (`pass` omits `release.publishable`)`.

**Live-caller chain / probe:** `scripts/validity-gates.ts#main:94-101` → `runSelfCheck` → exit code; release path passes `--baseline committed` which masks it.

**Evidence ([R] runtime-probed):** Probe without `--baseline`: exit 0, `pass:true`, `harnessPass:true`, `releasePublishable:false`, `missing:[V1,V2,V3,V4,V5,V8]`; with `--baseline committed` exit 1 for beatability only.

**Impact:** An operator running the documented self-check sees a green result while the release report is not publishable.

**Fix:** Fold `release.publishable` into `pass` or split into `harnessPass`/`publicationReady` and exit nonzero on the latter.

## F3 — Medium: No committed baseline artifact, emitter not wired into check/release

**File/symbol:** `scripts/baseline-emit.ts#DEFAULT_OUTPUT:15-21, #recompute:36-55; src/farmbench/validity/baselines.ts#runOperatorBaselines:31-50`.

**Live-caller chain / probe:** Emitter is standalone; `package.json` `check` and `scripts/release.ts#RELEASE_COMMANDS` contain no baseline-emit/check step.

**Evidence ([A] committed-artifact / generated-artifact):** `docs/reference/committed-baselines.json` does not exist; `runOperatorBaselines` has no production caller other than the emitter ([S]).

**Impact:** The agent cannot discover, regenerate or drift-check the committed baseline through normal commands.

**Fix:** Commit the emitter output, add `baseline:emit`/`baseline:check` scripts, wire the check into `check`, and expose a baseline manifest tool/observation field.

## F4 — Medium: Supplied outcome claim never verified against recomputed outcome

**File/symbol:** `src/farmbench/validity/baselines.ts#parseBaselineGateInput:186, #evaluateRecomputedBaselineReleaseGate:265-272`.

**Live-caller chain / probe:** Strict gate → `runLifecycleDriver` → `measured.outcome` discarded; `lat.md/scoring.md#NAV and outcomes` treats outcome as part of the scored result.

**Evidence ([S] source-verified):** Source shows only NAV and hash in the mismatch condition ([S]); probe with a falsified outcome would still pass NAV/hash checks.

**Impact:** A fabricated `outcome:'completed'` on a bankrupt baseline would not block a release.

**Fix:** Add `measured.outcome !== baseline.outcome` to the mismatch condition and emit an `outcome mismatch` failure.

## F5 — Low: No seed-set / ruleset / engine-version binding in the gate input

**File/symbol:** `src/farmbench/validity/baselines.ts#parseBaselineGateInput:147-203, #evaluateRecomputedBaselineReleaseGate:252`.

**Live-caller chain / probe:** Parser accepts any non-empty seed; `days = options.days ?? 365` is a hidden default; `scripts/reference-year-common.ts#REFERENCE_SEEDS` is not imported.

**Evidence ([S] source-verified):** Emitter writes `engineVersion`/`schemaVersion` into its artifact, but the gate input type carries neither ([S]).

**Impact:** Two engines with different rules could reuse the same sentinel; a non-365 `days` baseline passes through silently.

**Fix:** Add a committed manifest (seed, driver, days, rulesHash, catalogHash, engineVersion) and validate parsed input against it.

---

## Resolved since the earlier audit (now fixed — not open findings)

The following stale claims were re-verified and are **fixed in current source**. They are recorded here so a reader does not re-report them, and so the evidence for the fix is auditable:

- **Stale F1 — 'committed sentinel drifted; every rerun fails with evidence mismatch'** — Sentinel values now equal fresh `--seed 1` recompute; no `evidence mismatch` rows remain ([R], `selfcheck.json`). The remaining failure is a different, beatability defect recorded as F1. ([R] runtime-probed)
- **Stale F2 — 'non-strict gate trusts fabricated NAV/hash if called directly'** — Strict gate now recomputes and rejects fabricated values with measured numbers printed ([R]); `evaluateBaselineReleaseGate` is internal-only and the public facet exports only the strict gate ([S]). ([S] source-verified)
- **Stale F3 — 'runOperatorBaselines/compareBaselines are dead code with no emitter'** — `scripts/baseline-emit.ts` now calls `runOperatorBaselines`, and `public/ops-validity.ts` exports the strict gate, parser and sentinel ([S]). Remaining gaps (no committed artifact, no agent visibility) are F3. ([S] source-verified)
- **Stale F4 — 'baseline producers unavailable to operator'** — Emitter added with `--seed`/`--days`/`--check`/`--out` CLI ([S]). ([S] source-verified)

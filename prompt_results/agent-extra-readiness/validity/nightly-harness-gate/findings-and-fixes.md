# Findings and fixes — nightly harness gate

**Verdict:** PARTIAL — 4 open findings (2 High, 2 Medium); 3 stale findings resolved, 2 re-verified as open.

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe. **[S]** = source-verified; **[R]** = runtime-probed in this audit (`/tmp/opencode/fb023/`); **[A]** = committed/generated artifact. No source was modified.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Release workflow never runs `--nightly` [S]/[R] |
| F2 | High | Nightly `blocked` never reaches V1-V9 [S] |
| F3 | Medium | Artifact stdout-only; seedSetHash nested; `--check` hash-only [R] |
| F4 | Medium | No committed nightly profile pins counts/minimums [S]/[R] |

---

## F1 — High: Release workflow never invokes the nightly gate

**File/symbol:** `scripts/release.ts#RELEASE_COMMANDS:94-119 (no `--nightly` entry); scripts/validity-gates.ts#main:102-104`.

**Live-caller chain / probe:** `main` routes `--nightly` only when explicitly passed; `runReleaseWorkflow:176-185` spawns only RELEASE_COMMANDS.

**Evidence ([R] runtime-probed):** `bun run validity:gates -- --nightly --master-seed 1 --examples 4 --driver-samples 2 --require-minimums` → exit 1, `kind:'nightly_gate'`, `blocked:true`; this output is absent from collect/self-check/release artifacts ([R]).

**Impact:** A nightly regression cannot block a release through the shipped workflow.

**Fix:** Add a `--nightly --require-minimums` step to RELEASE_COMMANDS and persist its blocked/reportHash in dist/release.json.

## F2 — High: Nightly `blocked` result never reaches V1-V9

**File/symbol:** `src/farmbench/validity/gates.ts#ValidityEvidence:152-168, #ValidityVerifiers:93-101, #evaluateValidityGates:190-247`.

**Live-caller chain / probe:** `runNightly` and `runCollection` are disjoint `main` branches; no nightly evidence section or verifier hook exists.

**Evidence ([S] source-verified):** `collect.json` has no nightly field; `evaluateValidityGates` source has no nightly gate ([S]/[R]).

**Impact:** Nightly regressions and baseline status cannot change the publish/no-publish decision.

**Fix:** Add a nightly evidence section and gate that fails closed on blocked/missing evidence; merge baselineGate.pass.

## F3 — Medium: Nightly artifact is stdout-only; seed-set hash nested, `--check` compares only reportHash

**File/symbol:** `scripts/validity-gates.ts#runNightly:192-239; nightly-harness.ts#buildNightlyArtifact:357`.

**Live-caller chain / probe:** `runNightly` prints the artifact; no `--out` option; `--check` reads `reportHash` only.

**Evidence ([R] runtime-probed):** Probe: `seedSetHash` present only in `artifact.report`; top-level JSON lacks it ([R], `nightly.json`).

**Impact:** An operator cannot easily retain/compare the full reviewed scope; scope/seed drift is invisible to `--check`.

**Fix:** Add `--out`, promote scope fields to top level, and compare them in `--check`.

## F4 — Medium: No committed nightly profile pins production counts/require-minimums

**File/symbol:** `scripts/validity-gates.ts#runNightly:168-190 (CLI-controlled counts); nightly-harness.ts#belowMinimums:320-323`.

**Live-caller chain / probe:** Counts default to constants but can be overridden by any operator; no committed profile consumed by release.

**Evidence ([S] source-verified):** Probe used reduced counts; blocked only because `--require-minimums` was explicitly supplied ([R]).

**Impact:** A release probe can be silently weakened by omitting flags.

**Fix:** Commit a profile artifact with counts and `requireMinimums:true`, and have release pass it explicitly.

---

## Resolved since the earlier audit (now fixed — not open findings)

The following stale claims were re-verified and are **fixed in current source**. They are recorded here so a reader does not re-report them, and so the evidence for the fix is auditable:

- **Stale F1 — 'buildNightlyArtifact is dead code / no content hash'** — `runNightly:192` now calls it and prints `reportHash` (`e5c0e927…`); `--check` compares prior hash ([S]/[R], `nightly.json`). ([R] runtime-probed)
- **Stale F2 — 'release never invokes nightly'** — Still open as F1 — re-verified. ([S] source-verified)
- **Stale F3 — 'nightly blocked never reaches V1-V9'** — Still open as F2 — re-verified. ([S] source-verified)
- **Stale F4 — 'emitted JSON hides seed-set hash and scope'** — Resolved at artifact level: `artifact.report.seedSetHash=792c4e6b…` and full `artifact` are printed ([R]); remaining top-level/--check gap is F3. ([R] runtime-probed)
- **Stale F5 — 'requireMinimums not passed by CLI nightly path'** — CLI now has `--require-minimums` and `runNightly:184` passes it; probe blocked:true ([S]/[R]). ([S] source-verified)

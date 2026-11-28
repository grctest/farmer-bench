# Nightly harness gate farmer — readiness audit (re-run against current source)

**Verdict:** **PARTIAL / FAIL at release seam — harness and hashed artifact are live, but release never consumes them.** 4 open findings (2 High, 2 Medium); 3 stale claims resolved, 2 still open.

**Lens:** the seeded nightly validity artifact is actually reviewed and can block a release on regression

This folder fully replaces an earlier stale audit. Every claimed gap was re-verified against the current `src/`, `scripts/` and `lat.md/` trees on the audit date; findings that were fixed since the earlier run are recorded as resolved, not repeated as open defects. Evidence labels: **[S] source-verified** (direct read plus caller chain), **[R] runtime-probed** (fixed-seed dispatcher/script/helper probe), **[A] committed/generated artifact**. Probe outputs live in `/tmp/opencode/fb023/` (`selfcheck.json`, `selfcheck-nobase.json`, `collect.json`, `nightly.json`, `probe.json`).

No source file, test, config, `lat.md` doc, prompt, or golden/reference artifact was changed by this audit; only the ten documents in this folder were rewritten.

## Design references consulted

- `lat.md/validity.md#Nightly harness` (13-17) — sample counts, blocked conditions, hashed artifact.
- `lat.md/validity-evidence.md#Baselines` (7-11) — baseline regression evidence.
- `lat.md/validity.md#Publication gates` (7-11) — blocking result reaching publish decision.
- `lat.md/scripts-and-tooling.md#Calibration and release` (31-37) — release steps.
- `README.md`.

## Stage documents

- `01-orientation.md` — Orientation — what does nightly sample and what blocks?
- `02-harness-invocation.md` — Harness invocation — are the counts actually executed?
- `03-blocking-report.md` — Blocking report — is the emitted JSON reviewable?
- `04-regression-probe.md` — Regression probe — does `blocked` flip on regression?
- `05-artifact-wrapping.md` — Artifact wrapping — is there a content-hashed reviewable artifact?
- `06-baseline-gate.md` — Baseline gate — does nightly regression feed V1-V9?
- `07-release-wiring.md` — Release wiring — does release run the nightly gate?
- `08-evidence-and-settlement.md` — Evidence and settlement — is the nightly artifact advisory?

- `findings-and-fixes.md` — severity-ranked current findings, exact symbol-level fixes, and a resolved-items register.

## Top findings

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Release workflow never runs `--nightly` [S]/[R] |
| F2 | High | Nightly `blocked` never reaches V1-V9 [S] |
| F3 | Medium | Artifact stdout-only; seedSetHash nested; `--check` hash-only [R] |
| F4 | Medium | No committed nightly profile pins counts/minimums [S]/[R] |

# Release publication seam farmer — readiness audit (re-run against current source)

**Verdict:** **FAIL — report writer is still ungated; release cannot demonstrate a clean pass.** 4 open findings (1 Critical, 1 High, 2 Medium); 1 stale claim resolved (dominance default), 1 resolved (coverage assertions).

**Lens:** a season report cannot be published without V1-V9 and with thin dominance evidence

This folder fully replaces an earlier stale audit. Every claimed gap was re-verified against the current `src/`, `scripts/` and `lat.md/` trees on the audit date; findings that were fixed since the earlier run are recorded as resolved, not repeated as open defects. Evidence labels: **[S] source-verified** (direct read plus caller chain), **[R] runtime-probed** (fixed-seed dispatcher/script/helper probe), **[A] committed/generated artifact**. Probe outputs live in `/tmp/opencode/fb023/` (`selfcheck.json`, `selfcheck-nobase.json`, `collect.json`, `nightly.json`, `probe.json`).

No source file, test, config, `lat.md` doc, prompt, or golden/reference artifact was changed by this audit; only the ten documents in this folder were rewritten.

## Design references consulted

- `lat.md/season-workflows.md#Reports` (41-47) — report writer and evidence collector.
- `lat.md/scripts-and-tooling.md#Calibration and release` (31-37) — RELEASE_COMMANDS and dist/release.json.
- `lat.md/validity.md#Publication gates` (7-11) — V1-V9/V10 fail-closed report.
- `lat.md/validity-evidence.md#Automated evidence assembly` (51-55) — opt-in external sections.
- `README.md`.

## Stage documents

- `01-orientation.md` — Orientation — command surface and publication preconditions
- `02-command-exposure.md` — Command exposure — are release commands registered and routed?
- `03-report-build.md` — Report build — does it consume settled, rankable results?
- `04-evidence-collection.md` — Evidence collection — V1-V9 status and dominance seeds
- `05-report-write.md` — Report write — does writing record gates and evidence?
- `06-gate-call-check.md` — Gate call check — is the validity release report on the report/release path?
- `07-dominance-seed-probe.md` — Dominance-seed probe — default 2 vs V7 minimum 4
- `08-evidence-and-settlement.md` — Evidence and settlement — is the seam cosmetic?

- `findings-and-fixes.md` — severity-ranked current findings, exact symbol-level fixes, and a resolved-items register.

## Top findings

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `writeSeasonReport` ungated; no V1-V9 in report [S] |
| F2 | High | Only gate-aware release step always exits 1 [R] |
| F3 | Medium | `dist/release.json` stores only exit codes [S] |
| F4 | Medium | Report build does not verify settlement [S] |

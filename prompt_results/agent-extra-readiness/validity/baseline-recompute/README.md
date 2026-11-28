# Baseline recompute farmer — readiness audit (re-run against current source)

**Verdict:** **PARTIAL — recompute is live and tamper-detecting, but the release path is red and agent visibility is incomplete.** 5 open findings (2 High, 2 Medium, 1 Low); 4 stale claims resolved.

**Lens:** baseline recomputation is live, observable and correct (supplied NAV/hash are claims to verify, not truth)

This folder fully replaces an earlier stale audit. Every claimed gap was re-verified against the current `src/`, `scripts/` and `lat.md/` trees on the audit date; findings that were fixed since the earlier run are recorded as resolved, not repeated as open defects. Evidence labels: **[S] source-verified** (direct read plus caller chain), **[R] runtime-probed** (fixed-seed dispatcher/script/helper probe), **[A] committed/generated artifact**. Probe outputs live in `/tmp/opencode/fb023/` (`selfcheck.json`, `selfcheck-nobase.json`, `collect.json`, `nightly.json`, `probe.json`).

No source file, test, config, `lat.md` doc, prompt, or golden/reference artifact was changed by this audit; only the ten documents in this folder were rewritten.

## Design references consulted

- `lat.md/validity-evidence.md#Baselines` (lines 7-11) — named helpers and committed-seed recompute contract.
- `lat.md/validity.md#Publication gates` (7-11) — fail-closed V1-V9/V10 release decision.
- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — canonical SHA-256 identity.
- `lat.md/scoring.md#NAV and outcomes` (9-13) — score/outcome authority.
- `README.md` — repository overview and tool surface.

## Stage documents

- `01-orientation.md` — Orientation — does the agent see the committed seed?
- `02-input-parse.md` — Input parse — NAV/hash as claims
- `03-committed-seed-rerun.md` — Committed-seed rerun — does `--seed 1` reproduce?
- `04-hash-check.md` — Hash check — mismatch detection
- `05-nav-check.md` — NAV check — beatability and tolerance
- `06-trust-probe.md` — Trust probe — favorable figures with no rerun artifact
- `07-release-decision.md` — Release decision — does the gate reach a publish decision?
- `08-evidence-and-settlement.md` — Evidence and settlement — observable effect

- `findings-and-fixes.md` — severity-ranked current findings, exact symbol-level fixes, and a resolved-items register.

## Top findings

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Committed sentinel still fails, now on survivalist < cash_out beatability [R] |
| F2 | High | Self-check exits 0 with V1-V5/V8 missing when baseline flag omitted [R] |
| F3 | Medium | No committed baseline artifact; emitter unwired [A] |
| F4 | Medium | Supplied `outcome` claim not compared to recomputed outcome [S] |
| F5 | Low | No seed/ruleset/engine-version binding in gate input [S] |

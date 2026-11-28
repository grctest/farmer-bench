# Catalog provenance register farmer — readiness audit (re-run against current source)

**Verdict:** **PARTIAL — source register is enforced at load; publication hash and release wiring still omit provenance tags.** 4 open findings (1 High, 2 Medium, 1 Low); 3 stale claims resolved/partially resolved.

**Lens:** unsourced or untagged constants cannot reach a published run

This folder fully replaces an earlier stale audit. Every claimed gap was re-verified against the current `src/`, `scripts/` and `lat.md/` trees on the audit date; findings that were fixed since the earlier run are recorded as resolved, not repeated as open defects. Evidence labels: **[S] source-verified** (direct read plus caller chain), **[R] runtime-probed** (fixed-seed dispatcher/script/helper probe), **[A] committed/generated artifact**. Probe outputs live in `/tmp/opencode/fb023/` (`selfcheck.json`, `selfcheck-nobase.json`, `collect.json`, `nightly.json`, `probe.json`).

No source file, test, config, `lat.md` doc, prompt, or golden/reference artifact was changed by this audit; only the ten documents in this folder were rewritten.

## Design references consulted

- `lat.md/catalog-domains.md#Registers and realism data` (15-19) — source + provisional registers and coverage.
- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — canonical SHA-256 identity.
- `lat.md/scripts-and-tooling.md#Catalog and methodology` (23-29), `#Calibration and release` (31-37).
- `lat.md/catalog-domains.md` (7) — bundle hash binds catalog tables.
- `README.md`.

## Stage documents

- `01-orientation.md` — Orientation — which constants need a source/provisional tag?
- `02-bundle-build.md` — Bundle build — canonical hash from a `--seed 1` season
- `03-source-register-check.md` — Source register check — does load reject an unsourced row?
- `04-provisional-register-check.md` — Provisional register check — full enumeration and reachability
- `05-hash-binding.md` — Hash binding — do tags reach the published digest?
- `06-untagged-probe.md` — Untagged probe — injecting an untagged price constant
- `07-publication-attempt.md` — Publication attempt — is an untagged constant rejected through the tool surface?
- `08-evidence-and-settlement.md` — Evidence and settlement — are registers advisory?

- `findings-and-fixes.md` — severity-ranked current findings, exact symbol-level fixes, and a resolved-items register.

## Top findings

| ID | Severity | One-line |
|---|---|---|
| F1 | High | catalogHash omits register tags; separate provenance digest not bound [R] |
| F2 | Medium | Provisional coverage absent from check/release; V8 missing [S]/[R] |
| F3 | Medium | Publication writer does not gate on register state [S] |
| F4 | Low | No agent-visible provenance/register surface [S] |

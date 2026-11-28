# Scoring-policy hash farmer — readiness audit (re-run against current source)

**Verdict:** **PARTIAL — hash composition and seal self-consistency are correct; current-policy verification and publication seed-list hygiene are not.** 5 open findings (1 High, 3 Medium, 1 Low); 4 stale claims resolved/partially resolved.

**Lens:** scoring identity is bound into sealed result provenance and public artifacts must not disclose seeds

This folder fully replaces an earlier stale audit. Every claimed gap was re-verified against the current `src/`, `scripts/` and `lat.md/` trees on the audit date; findings that were fixed since the earlier run are recorded as resolved, not repeated as open defects. Evidence labels: **[S] source-verified** (direct read plus caller chain), **[R] runtime-probed** (fixed-seed dispatcher/script/helper probe), **[A] committed/generated artifact**. Probe outputs live in `/tmp/opencode/fb023/` (`selfcheck.json`, `selfcheck-nobase.json`, `collect.json`, `nightly.json`, `probe.json`).

No source file, test, config, `lat.md` doc, prompt, or golden/reference artifact was changed by this audit; only the ten documents in this folder were rewritten.

## Design references consulted

- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — policy hash covers both haircut tables.
- `lat.md/provenance-integrity.md#Manifest and result sealing` (25-31) — seal verify + seed hygiene.
- `lat.md/scoring.md#NAV and outcomes` (9-13) — score/outcome authority.
- `lat.md/validity.md#Independent verifiers` (43-47) — gates should recompute, not trust.
- `README.md`.

## Stage documents

- `01-orientation.md` — Orientation — does the agent see policy hash/version/haircuts?
- `02-scoring-run.md` — Scoring run — is NAV produced by the authoritative function?
- `03-policy-identity.md` — Policy identity — binding is already correct; probe is verification, not editing
- `04-seal.md` — Seal — does the sealed result carry scoring identity?
- `05-tamper-probe.md` — Tamper probe — does verification detect a tampered record?
- `06-version-binding.md` — Version binding — a version change without a runtime knob
- `07-seed-disclosure-probe.md` — Seed-disclosure probe — public artifacts and real seeds
- `08-evidence-and-settlement.md` — Evidence and settlement — is the hash cosmetic?

- `findings-and-fixes.md` — severity-ranked current findings, exact symbol-level fixes, and a resolved-items register.

## Top findings

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Publication writes pass no seed list; note-value seed leak passes [R] |
| F2 | Medium | Sealed records never checked against current policy [R] |
| F3 | Medium | Disclosure/parity helpers unreachable (empty parity now fails) [S]/[R] |
| F4 | Medium | `scoreFarmRun` does not stamp policy identity [S] |
| F5 | Low | Unchecked sealed→v1 cast helper [S] |

# V9 tool-boundary security farmer — readiness audit (re-run against current source)

**Verdict:** **PARTIAL — measured boundary/secret scan are live in scripts; the gate itself still trusts the V9 record and disclosure helpers are unreachable.** 4 open findings (2 High, 2 Medium); 4 stale claims resolved, 2 re-verified as open.

**Lens:** the V9 evidence record is genuinely produced by tool-boundary and seed-disclosure checks that can fail a release

This folder fully replaces an earlier stale audit. Every claimed gap was re-verified against the current `src/`, `scripts/` and `lat.md/` trees on the audit date; findings that were fixed since the earlier run are recorded as resolved, not repeated as open defects. Evidence labels: **[S] source-verified** (direct read plus caller chain), **[R] runtime-probed** (fixed-seed dispatcher/script/helper probe), **[A] committed/generated artifact**. Probe outputs live in `/tmp/opencode/fb023/` (`selfcheck.json`, `selfcheck-nobase.json`, `collect.json`, `nightly.json`, `probe.json`).

No source file, test, config, `lat.md` doc, prompt, or golden/reference artifact was changed by this audit; only the ten documents in this folder were rewritten.

## Design references consulted

- `lat.md/validity.md#Independent verifiers` (43-47) — gates recompute, not trust booleans.
- `lat.md/design-decisions.md#Gameability resistance` (59-65) — stub evidence must not pass V9.
- `lat.md/public-api.md#Tool envelopes` (17-23) — declared tool boundary.
- `lat.md/validity-evidence.md#Capabilities and disclosure` (21-25) — probes, scan, parity.
- `README.md`.

## Stage documents

- `01-orientation.md` — Orientation — what must V9 prove?
- `02-declared-surface.md` — Declared surface — providerVisibleTools vs exportToolSchemas
- `03-boundary-measurement.md` — Boundary measurement — does it detect an undeclared tool?
- `04-secret-scan.md` — Secret scan — real credential values in a public payload
- `05-v9-record.md` — V9 record — measured or stub-sourced?
- `06-seed-disclosure.md` — Seed disclosure — commitment and parity helpers
- `07-gate-evaluation.md` — Gate evaluation — does V9 fail closed on defects?
- `08-evidence-and-settlement.md` — Evidence and settlement — is V9 cosmetic?

- `findings-and-fixes.md` — severity-ranked current findings, exact symbol-level fixes, and a resolved-items register.

## Top findings

| ID | Severity | One-line |
|---|---|---|
| F1 | High | V9 gate trusts stub evidence; no recompute verifier [R] |
| F2 | High | Disclosure/parity helpers unreachable (empty parity fixed) [S]/[R] |
| F3 | Medium | Legacy boolean stub path still produces pass:true [R] |
| F4 | Medium | Declared allowlist is the registry itself [S] |

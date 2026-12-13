# Catalog-provenance-register farmer - audit index

Lens: unsourced or untagged constants cannot reach a published run.

## Overall verdict

**Fail.** The registers are real data structures and are folded into the catalog hash, but they gate only an enumerated allow-list of 88 required ids. A price constant added or changed in a catalog file has no register linkage, does not change `hashCatalogProvenance()`, passes the season-report provenance check, and is not inspected by the publication gate. The provisional register is not consulted on catalog load at all.

## Technical result

- 2 High, 3 Medium, 2 Low, 1 Info findings (see `findings-and-fixes.md`).
- Runtime: **not re-probed**. This audit is source-only (per batch rules); no dispatcher, season, or model call was run. Every claim below is a static caller-chain or schema check.

## Economic result

Not applicable: the lens is constant provenance, not farm profitability. Economically relevant note: no register row is `verified` (all 94 rows carry `url: null`, 93 are `low`, one is `medium`), so even the "sourced" side is document-backed tagging rather than independent corroboration. This does not change the verdict, which is about enforcement.

## Documents

- `stage-1-orientation.md` - what the agent can see about register requirements.
- `stage-2-bundle-build.md` - seed-1 bundle construction and canonical hash.
- `stage-3-source-register-check.md` - `assertSourceRegister` and its live callers.
- `stage-4-provisional-register-check.md` - provisional enumeration and coverage.
- `stage-5-hash-binding.md` - whether the bundle hash binds the tagged constants.
- `stage-6-untagged-probe.md` - injecting an untagged price constant (static trace).
- `stage-7-publication-attempt.md` - what blocks publication and what does not.
- `stage-8-evidence-settlement.md` - what a 365-day fixed-seed run would prove.
- `findings-and-fixes.md` - severity-ranked findings with file/symbol fixes.

## Design docs cited

`lat.md/catalog-domains.md#Registers and realism data` (including `### Operator evidence content hash`); `lat.md/provenance-integrity.md#Canonical hashing` and `#Cross-linking`; root `README.md`.

## Source anchors

`src/farmbench/catalog/source-register.ts`, `src/farmbench/catalog/provisional.ts`, `src/farmbench/catalog/loader.ts`, `src/farmbench/catalog/evidence-status.ts`, `src/farmbench/catalog/operator-evidence-integrity.ts`, `src/farmbench/season/reports.ts`, `src/farmbench/validity/publish-gate.ts`, `src/farmbench/tools/registry/observe.ts`, `scripts/calibration-report.ts`.

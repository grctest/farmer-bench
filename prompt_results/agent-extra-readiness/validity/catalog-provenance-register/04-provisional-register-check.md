# Stage 04: Provisional register check — full enumeration and reachability

Audit lens: unsourced or untagged constants cannot reach a published run. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`assertProvisionalCoverage` (`provisional.ts:974-985`) throws on any low-confidence constant id with no inventory row; `scripts/calibration-report.ts#buildCalibrationRelease:1069-1074` supplies `SOURCE_REGISTER.filter(confidence==='low').map(constantId)` ([S]). Probe: correct id list → no throw; wrong id field → throws with missing ids ([R], `probe.json`).

## What is broken or missing for an AI agent

The coverage call lives only in `scripts/calibration-report.ts`, which is **not** in the aggregate `check` script or `scripts/release.ts#RELEASE_COMMANDS` ([S]: `package.json` scripts, `release.ts:94-119`). Neither `--self-check` nor `--collect` supplies V8 calibration evidence by default ([R]: `collect.json` missing V8).

## How to fix it

Run `calibration:report --evidence-out` inside `check` and `RELEASE_COMMANDS`, and feed its V8 metrics into `validity:gates --collect --calibration-evidence` ([S]).

## Evidence

Probe: coverage assertion succeeds with correct ids ([R]); gate artifacts lack V8 ([R], `collect.json`/`selfcheck.json`).

## Design references

- `lat.md/catalog-domains.md#Registers and realism data` (15-19) — source + provisional registers and coverage.
- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — canonical SHA-256 identity.
- `lat.md/scripts-and-tooling.md#Catalog and methodology` (23-29), `#Calibration and release` (31-37).
- `lat.md/catalog-domains.md` (7) — bundle hash binds catalog tables.
- `README.md`.

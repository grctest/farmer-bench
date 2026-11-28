# Stage 06: Untagged probe — injecting an untagged price constant

Audit lens: unsourced or untagged constants cannot reach a published run. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

Source-register missing ids now fail at load (`loader.ts:308-312`) and provisional coverage fails in the calibration release report (`calibration-report.ts:1069-1074`) ([S]). No source tag was edited in this audit, per the persona constraint ([S]).

## What is broken or missing for an AI agent

A price constant that appears only as an engine literal is not covered by either register: `buildCatalogBundle` validates shape and required ids but does not scan engine literals, and `market-sale-paths.ts#gradeDiscountFromPriceCents` reads pricing values without a register lookup ([S]). Therefore an untagged constant can still reach a run; the 'injection probe' was **not** run as a real value edit, so this is a caller-chain finding, not a runtime-probed one ([S]).

## How to fix it

Generate the required-id list from engine constant reads and fail bundle load on any untagged read; add a scratch-copy probe that removes one tag and checks the load throws ([S]).

## Evidence

Caller-chain/source-verified only; no tag was edited and no fabricated provenance was created ([S]).

## Design references

- `lat.md/catalog-domains.md#Registers and realism data` (15-19) — source + provisional registers and coverage.
- `lat.md/provenance-integrity.md#Canonical hashing` (9-15) — canonical SHA-256 identity.
- `lat.md/scripts-and-tooling.md#Catalog and methodology` (23-29), `#Calibration and release` (31-37).
- `lat.md/catalog-domains.md` (7) — bundle hash binds catalog tables.
- `README.md`.

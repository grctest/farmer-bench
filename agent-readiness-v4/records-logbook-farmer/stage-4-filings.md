# Stage 4 — Filings

The agent meets compliance filing requirements, lateness penalties and manure-plan deadline sweeps.

## Intended behavior

`lat.md/information-programs#Programs` and `lat.md/finance#Obligations` describe filing deadlines, lateness penalties and audit findings.

## What works now (source-verified)

- A late `acreage_report` still posts a published fine at Night with a compliance-penalty notice; MMP deadline sweeps are live (`src/farmbench/engine/compliance.ts`).

## What is broken or missing now

- **RL-4:** `src/farmbench/engine/compliance.ts:404,469` still punishes an honest empty nitrogen snapshot with `COMPLIANCE_AUDIT_FINDING`.
- **RL-5:** `src/farmbench/engine/compliance.ts:258` still skips `filedDay === null`, so unfiled requirements are never fined.
- **RL-7:** `src/farmbench/tools/registry/compliance.ts:479-481` still accepts a caller-supplied `filedDay`, enabling backdating.
- **RL-6:** static due days are absent from observations.

## Exact fixes

1. Pass the audit when snapshot and history are both empty (or return `PREREQUISITE`).
2. Penalize `filedDay:null` after the due day; set `filedDay` from the clock in the tool; publish filing deadlines.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*

# Stage 3 — Release

Purchases must post cash/ledger, store bounded dated records and respect the window.

## Intended behavior

`lat.md/finance.md#Ledger` describes release purchase postings.

## What works now (source-verified)

- `release_beneficials` charges exact per-acre cost, posts a balanced ledger pair and stores a capped dated record (`src/farmbench/engine/beneficials.ts:86-125`); the tool returns suppression for the profile's first target pest (`src/farmbench/tools/registry/field-work.ts:1250-1267`).

## What is broken or missing now

- **BIF-05:** the six-slot cap counts expired records with no pruning (`beneficials.ts:82-85`).
- Result omits efficacy/persistence/`untilDay` (BIF-02).

## Exact fixes

1. Prune expired releases on the night pass; return full release metadata.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*

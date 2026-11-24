# Stage 3 — Living with contracts

Rolls, cancellations, shortfalls, force majeure and default markers must settle visibly.

## Intended behavior

`lat.md/marketing-channels#Forward contracts and collections` and `lat.md/community-welfare#Counterparty reputation` describe fee-banded rolls/cancellations, shortfall penalties and default markers.

## What works now (source-verified)

- **CDM-09/02 FIXED:** roll/cancel helpers (`marketing-contracts.ts#contractRollOutcome`/`#contractCancelOutcome`) post real ledger entries; force-majeure evidence is state-derived and caller booleans are ignored (`src/farmbench/tools/registry/advanced-systems.ts:1190`+).
- **CDM-14 FIXED:** the seller shortfall branch now emits a `CONTRACT_DEFAULT` notice with penalty/blacklist/lien detail (`marketing-contracts.ts:1150-1167`).

## What is broken or missing now

- **CDM-18:** `cancel_forward_contract` still marks a contract `defaulted` without applying reputation/standing default markers (source-verified).
- **CDM-16:** no `relieved` forward-contract status exists (grep-verified), so a granted force-majeure claim still books a fictional full delivery.

## Exact fixes

1. Write a distinct `cancelled` status or apply the full default cascade on cancellation (CDM-18).
2. Add a `relieved` status accepted by `assertStateInvariants` and write it from `claim_force_majeure` (CDM-16).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*

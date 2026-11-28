# Stage 2 — Field conversion and structure

## Claim under audit

Verify all rejection codes, idempotency and failed-conversion non-posting.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `convert_field_to_energy` |
| Registration + availability predicate | diversification.ts registry order ~131 |
| Handler | diversified-enterprises.ts#convertFieldToEnergy:559-648 |
| Engine mutation | Field energyUse, structure, site record and ledger mutate |
| Scheduler / Night caller | Work-order/tick caller for conversion |
| Persisted state + invariants | Structure fields decommissionLiabilityCents and energyUse |
| Observation / alert | Status tools expose structure/liability |
| Ledger / NAV settlement | Capital debit + payable/liability posting |
| Exact source symbols | diversified-enterprises.ts:559-647; invariants-extra.ts:238,261 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | FIELD_HAS_CROP / ALREADY_CONVERTED / cap / funds guards | diversified-enterprises.ts:571-602 | source-verified | PASS |
| 2 | Capital and liability post together | diversified-enterprises.ts:603-632 | source-verified | PASS |
| 3 | Failed conversion posts nothing (guards precede postings) | diversified-enterprises.ts:571-607 | source-verified | PASS |
| 4 | Decommission can be discharged | no consumer found | source-verified | GAP — SO-01 |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PARTIAL | partial |
| Observable and recoverable | PASS | pass |
| Settled and durable | PARTIAL | SO-01 |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **SO-01 (Medium, open)** — Decommission liability has no discharge or execution seam

## Stage verdict

Stage 2 verdict: conversion is live; the liability is a permanent payable (SO-01).

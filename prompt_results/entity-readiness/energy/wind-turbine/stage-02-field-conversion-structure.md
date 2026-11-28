# Stage 2 — Field conversion and structure

## Claim under audit

Verify rejection codes, posting and discharge.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `convert_field_to_energy` |
| Registration + availability predicate | diversification.ts registry |
| Handler | diversified-enterprises.ts#convertFieldToEnergy:559-648 |
| Engine mutation | Field energyUse, structure, site record, ledger mutate |
| Scheduler / Night caller | Work-order/tick caller |
| Persisted state + invariants | Structure + decommissionLiabilityCents |
| Observation / alert | Status exposes structure |
| Ledger / NAV settlement | Capital debit + payable posted |
| Exact source symbols | diversified-enterprises.ts:571-647; invariants-extra.ts:238,261 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Standing crop / duplicate / cap / funds guards | diversified-enterprises.ts:571-602 | source-verified | PASS |
| 2 | Capital and liability posted | diversified-enterprises.ts:603-632 | source-verified | PASS |
| 3 | Discharge seam exists | no consumer found | source-verified | GAP — WI-01 |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PARTIAL | partial |
| Observable and recoverable | PASS | pass |
| Settled and durable | PARTIAL | WI-01 |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **WI-01 (Medium, open)** — Decommission liability has no discharge seam (shared with solar)

## Stage verdict

Stage 2 verdict: conversion live; liability permanent (WI-01).

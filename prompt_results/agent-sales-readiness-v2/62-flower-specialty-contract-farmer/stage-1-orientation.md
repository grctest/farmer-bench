# Stage 1 - Orientation

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works**.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Terms tool exposed | `get_specialty_terms` lists every programme id, or one programme's full terms | `src/farmbench/tools/registry/markets-specialty.ts:765` | source-verified |
| Florist programme listed | `FLORIST_PROGRAMME_ID` row in `SPECIALTY_PROGRAMME_TERMS` | `src/farmbench/engine/specialty-contracts.ts:1010` | source-verified |
| Required documents visible | `documents` array on the terms row | `src/farmbench/engine/specialty-contracts.ts:1012` | source-verified |
| Slots visible | `deliverySlots: ['morning','afternoon']` | `src/farmbench/engine/specialty-contracts.ts:1034` | source-verified |
| Settlement status visible | `get_market_standing` exposes direct sales and counterparty standing | `src/farmbench/tools/registry/market-channels.ts:388` | source-verified |
| Contract record readable | signed contracts persisted on the extended seam | `src/farmbench/engine/specialty-contracts.ts:54` (`signedSpecialtyContractsFor`) | source-verified |

## Trace

An agent can call `get_specialty_terms` with no id to discover `florist_recurring`, then with the id to read its documents, premium text, obligations, traps, unit (`bunch`), slots, recurring flag and shortfall rate. Signed contracts and their filed documents are part of persisted state and are returned by settlement responses.

## What works

The programme terms, documents, slots, premium and shortfall are all discoverable before a delivery is attempted.

## What is broken

Nothing in this stage.

## Fix

None.

# Stage 4 — Embryo transfer (partially functional)

Embryo transfer is priced, seeded and writes genetics to both sides, but the provider-facing schema omits the donor/recipient identifiers the handler reads.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Fail | source-verified | handler `stringArgAny(input,'donorHerdId','donor_id','donorId')` and recipient equivalent (`tools/registry/advanced-reproduction.ts:57-67`); provider fallback keys lack donor/recipient (see AR-01) |
| Reachable | Pass | source-verified | phase M/A/E, livestock domain |
| Executed | Pass | source-verified | `transferEmbryo` `engine/advanced-reproduction.ts:314` |
| Effective | Pass | source-verified | `EMBRYO_TRANSFER_COST_CENTS=250_000`, `EMBRYO_TRANSFER_SUCCESS=0.5` (:65,:68); donor EPDs/inbreeding stamped from persisted genetics via `donorGeneticsStamp` (:~270); recipient gets `embryoDonorGenetics` (design doc) |
| Observable | Pass | source-verified | transfer records on both herds' `advancedReproduction.transfers` |
| Settled | Pass | source-verified | balanced fee posting via `pay` |
| Repeatable | Pass | source-verified | seeded on a dedicated stream; unique transfer IDs from state |

## Trace

`normalizeToolArgKeys` maps `donor_id → donorId` and `donorId → donorHerdId` in a single pass over the original record, so a snake-only call does not chain through to `donorHerdId`; however the handler itself reads all three spellings via `stringArgAny`, so a permissive dispatcher call still resolves the ids. The strict provider schema remains the blocker (AR-01).

The parturition row written at transfer is `forecastOnly: true` — the recipient's `breeding.daysBred`, advanced by `advanceHerdGestation`, is the real birth authority (`lat.md/livestock-systems.md#Advanced reproduction`).

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Handler accepts three donor/recipient spellings | source-verified | `tools/registry/advanced-reproduction.ts:57-67` |
| Genetics stamped from persisted ledger | source-verified | `advanced-reproduction.ts#donorGeneticsStamp` :~270 |
| Provider schema omits ids | source-verified | `input-schema-fallbacks.ts` no per-tool entry |

Finding: AR-01. No runtime probe.

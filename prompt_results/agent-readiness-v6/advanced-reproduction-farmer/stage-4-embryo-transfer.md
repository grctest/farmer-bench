# Stage 4 — Embryo transfer (Partially functional)

Transfers are priced, seeded and uniquely identified, but the provider schema omits the donor/recipient herd identifiers.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Fail | source-verified | handler reads `donorHerdId`/`donor_id`/`donorId` and `recipientHerdId`/`recipient_id`/`recipientId` (`advanced-reproduction.ts:53-60`); schema admits only `donorId`/`recipientId` (`input-schema-fallbacks.ts:473-476`) |
| Executed | Pass | source-verified | `transferEmbryo:314` checks distinct owned compatible open herds, debits cost, seeded `EMBRYO_TRANSFER_SUCCESS=0.5` (`:68,357`) |
| Effective | Pass | source-verified | records on donor and recipient sides, `BREED-ET-` breeding record (`:405`) |
| Durable | Pass | source-verified | unique id `ET-${yearIndex}-${day}-${recipientHerdId}-${n}` (`:360`) |

## Trace

`transferEmbryo` returns UNKNOWN_HERD/WRONG_SPECIES/RECIPIENT_NOT_READY codes; success mutates recipient breeding to bred with the seeded draw on the conception stream. The only gap is AR-01's schema omission of the canonical `donorHerdId`/`recipientHerdId` spellings the handler prefers.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Transfer mechanics live | source-verified | `advanced-reproduction.ts#transferEmbryo:314` |
| Unique transfer id | source-verified | `:360` |
| Schema omits herd ids | source-verified | `input-schema-fallbacks.ts:473-476` |

Finding AR-01 (high). No runtime probe.

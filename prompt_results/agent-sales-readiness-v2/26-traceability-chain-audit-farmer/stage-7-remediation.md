# Stage 7 — Remediation

The agent can now close lifecycle-chain duties through `record_chain_audit`, which is a real improvement over v1. It still cannot repair a *lot-level* custody gap: there is no tool to write `origin`/`seedLotId` onto an existing lot, and recording a duty does not change `traceabilityComplete`.

## What works

- `record_chain_audit` validates `dutyId` against `allDuties()` and `chainId` against `LIFECYCLE_CHAINS`, then appends a durable row (`src/farmbench/tools/registry/foundation.ts:744-802`); `allDuties()` is the authoritative duty list (`engine/lifecycle-chains.ts:463-466`). [[lat.md/compliance-trade#Compliance and trade integrity#Chain audit and verification]]
- `get_chain_audit` reports the resulting `complete/missing/waived` rows immediately (`:33-82`, tool at `foundation.ts:741-742`), so an agent can verify a repair in one read call.
- Observation already names the outstanding duty ids (`observe-views.ts:642-646`), giving the agent a repair target.
- Livestock and bee workflows write their own duty rows at settlement (`registry-livestock-followups.ts:92,266,331,591,644,705,760`; `registry-apiary-harvest.ts:313`).

## What is broken or missing for an AI agent

- No tool writes `origin` onto an existing lot; the only live `origin:` write is inside `collectLivestock` (`tools/livestock/registry-livestock.ts:859`), and `seedLotId` is accepted at planting (`tools/registry-work-order-planting.ts:1144-1146`) but consumed for germination (`crop-completion.ts:514-518`), not stamped as lot provenance. (F-07)
- Recording a `complete` duty row does not change `traceabilityComplete(lot)`: that predicate still reads only lot fields (`food-safety.ts:182-204`). A repaired custody chain is therefore not a repairable sale outcome. (F-01)
- `waived` rows count as neither complete nor missing in `chainAuditReport`'s summary (`:66-73`), and `auditReady` requires `audit.complete === audit.total` (`verification.ts:573`), so a waived duty permanently blocks the reported clean-audit credit with no documented override tool. (F-04)

## How to fix

1. Add `attach_lot_origin(lotId, originRef, seedLotId?)` and make `record_chain_audit(lotId?)` stamp the same reference; validate with `traceabilityComplete` after the write.
2. Let an audit-complete duty satisfy the traceability argument at sale, so remediation changes acceptance.
3. Decide and document how `waived` interacts with `auditReady`, and expose that rule in the tool result.

## Evidence

`foundation.ts:744-802`; `lifecycle-chains.ts:463-466`; `chain-audit.ts:33-82,85-115`; `registry-livestock.ts:859`; `registry-work-order-planting.ts:1144-1146`; `crop-completion.ts:514-518`; `food-safety.ts:182-204`; `verification.ts:568-573`. Probe unavailable (EIO).

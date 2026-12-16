# Stage 7 — Spoilage and lineage

**Verdict: fully functional.** Lineage reaches the raw bunch lot, spoilage is observable, and a spoiled batch cannot be re-sold or haircut twice.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `record_chain_audit`, `sample_lot`, `get_lot_provenance` | source-verified |
| Reachable | pass | finished lot exists | source-verified |
| Executed | pass | `getLotProvenance` resolves `processedFromLotId` to the raw lot (`VA-05 resolved`); `recordChainAudit` (`chain-audit.ts:117`) | source-verified |
| Effective | pass | lineage `sourceLotId`/`traceabilityLotId`; spoilage share persisted |
| Observable | pass | provenance readout; spoilage in sale block; expiry alerts |
| Settled/durable | pass | one haircut per lot; sale refusal does not mutate |

## Trace

- Engine: `getLotProvenance`, `recordChainAudit` (`chain-audit.ts:117`), `advanceProcessingNight`.
- Persisted state: `processedFromLotId`, `sourceLotId`, `traceabilityLotId`, expiry, spoilage.

## Notes

Traceability is complete enough that the finished-good gate can pass only when the raw lot chain is intact; a cull or spoiled lot is refused by the same gate.

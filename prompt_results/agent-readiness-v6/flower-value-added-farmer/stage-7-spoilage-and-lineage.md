# Stage 7 — Spoilage and lineage — flower value-added farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `record_chain_audit`, `sample_lot`, `get_lot_provenance` | `engine/chain-audit.ts#recordChainAudit`, `tools/registry/quotes.ts#getLotProvenance` | single registrations | source-verified |
| Effective | lineage persistence | `value-added-processing.ts#processValueAddedBatch` (`processedFromLotId`) | raw→finished link stored | source-verified |
| Observable | lineage readout | `quotes.ts#getLotProvenance` | generic; does not resolve `processed_*` → raw bunch (VA-05) | source-verified |
| Effective | double-haircut guard | `advanceProcessingNight`, `SHELF_LIFE_SPOILAGE_SHARE` | one-time expiry haircut | source-verified |

## Trace

- **Exposed / reachable:** chain-audit and provenance tools are available.
- **Executed / effective:** lineage is persisted and spoilage applied once.
- **Observable:** the readout cannot show a flower finished-good's raw stem/vase-life origin (VA-05).
- **Settled / repeatable:** no runtime replay.

## Gaps

- VA-05 (Medium): add flower finished-good lineage branch in `getLotProvenance`.

## Verdict rationale

Lineage exists in state but is not observable through the public provenance tool for flower finished goods.

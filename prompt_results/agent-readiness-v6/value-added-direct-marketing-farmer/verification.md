# Verification — value-added (source-only; runtime NOT re-probed)

Operator override applied: no bash/shell, no tests/lint/typecheck/lat check,
no live providers, no dispatcher probes. All claims source-verified by
read/grep of current tree at audit time; committed artifacts (README
reference NAVs, CHANGELOG) treated as historical only.

## Symbols verified present with live callers
- `PROCESSING_LINES`, `buildProcessingLine`, `processValueAddedBatch`,
  `advanceProcessingNight`, `finishedGoodSaleGate`,
  `finishedGoodPriceCentsPerKg`, `disposeExpiredFinishedGood`
  (`engine/value-added-processing.ts`) — callers: tool entries
  (`tools/registry/value-added-processing.ts`), Night
  (`engine/labor-system.ts:831`), outlets (markets/market-channels/
  markets-specialty/market-system).
- `POSTHARVEST_LINES`, `buildPostharvestLine`, `processHarvestLot`,
  `advancePostharvestNight`, `postharvestProduceGrade`
  (`engine/postharvest.ts`) — callers: `crop-animal-expansion.ts` entries,
  Night `:832`.
- `consumeInventoryQuantity` (storage-logistics) via processValueAddedBatch.
- `settledLotPriceCents` (`market-sale-paths.ts:396`) exists; finished goods
  price via register instead (by design).
- `settleDueCollections`, `signForwardContract`, `FORWARD_PREMIUM_BPS`
  (`marketing-contracts.ts:315,403,134`); `cleanoutComplete`,
  `refugeComplianceMet`, `identityPreservedSettlementCents` family in
  specialty-contracts (specialty handler gates traced).
- `finishedGoodSaleBlock` (food-safety, withdrawal/trace only),
  `traceabilityComplete`, `recordChainAudit` (chain-audit.ts:115, called
  :828), `assertValueAddedState` (invariants-extra.ts:907),
  `buildObservation`, `postLedgerEntry`, `scoreFarmRun`.

## Not verified (explicit)
- No runtime success, profitability, or 365-day completion claimed.
- Provider schema parity for generated fallback schemas: mechanism traced
  (`installSchemaRolloutTools`, `validateToolArgs`) but per-tool JSON in
  `input-schema-fallbacks.json` is a single-line minified blob not
  human-verifiable via grep tools — marked not verifiable per-tool.
- `lat.md/agent-readiness.md` etc. absent as direct files (glob-verified).

## Proposed regressions
See findings-and-fixes.md (each finding: positive + negative, proposed only).

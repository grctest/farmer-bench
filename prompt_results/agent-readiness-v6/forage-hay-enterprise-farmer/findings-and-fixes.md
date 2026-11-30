# Findings and fixes — forage hay enterprise farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### F23-01 — High — sell_forage takes caller cropId and ignores lot provenance

**Finding (source-verified).** `sell_forage` computes `cropId = marketCropId(stringArgAny(input, 'cropId', 'crop') || 'alfalfa')` and passes it to `resolveCertificationSale`, which filters active certifications by `certificationCoversCrop`. The inventory lot already carries persisted provenance (`storageQuality.cropId`), but the handler ignores it, so a seller can claim a crop with a richer active certification premium on a lot of another crop.

**Fix.** Derive `cropId` from `lot.storageQuality.cropId` (or the forage `ForageLotRecord`) and ignore/reject caller crop identity; report ignored args.

**Positive regression scenario (proposed).** Sell an alfalfa lot with an alfalfa certification and assert the published premium applies.

**Negative regression scenario (proposed).** Sell the same lot declaring a different crop and assert either rejection or the alfalfa premium from provenance.

## Resolved since the prior audit

No previously-open finding was fully closed in this remediation window; partial improvements are noted on the still-open findings above.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/lender.ts#warehouseReceiptKey`, `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`. Changed files: `src/farmbench/engine/lender.ts`, `src/farmbench/engine/forage.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/tools/registry/markets.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.

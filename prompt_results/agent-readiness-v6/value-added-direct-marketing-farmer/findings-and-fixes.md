# Findings and fixes — value added direct marketing farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### F10-01 — High — The specialty outlet sells a spoiled `processed_*` lot: `markets-specialty

**Finding (source-verified).** The specialty outlet sells a spoiled `processed_*` lot: `markets-specialty.ts:994-995` checks only `finishedGoodSaleGate`, while `markets.ts:152-155` and `market-channels.ts:661-667` add a `batches.some(b => b.outputLotId === lot.id && b.spoiled)` → `EXPIRED_PRODUCT` rejection. `finishedGoodSaleGate` (`:423-457`) has no spoilage clause; `advanceProcessingNight:898-902` sets `batch.spoiled = true` and haircuts `lot.valueCents` (`:883-892`) but does not set any field the gate reads.

**Fix.** Add a spoilage guard (or route through one authoritative gate with a spoilage block) before settlement in the specialty path, returning `EXPIRED_PRODUCT` with `enablingTool:'process_value_added_batch'` and zero payment.

**Positive regression scenario (proposed).** Spoil a finished lot and assert every outlet refuses it and no cash/receivable posts.

**Negative regression scenario (proposed).** Sell a fresh graded finished lot through the specialty channel and assert normal settlement.

### F10-02 — Medium — Spoilage enforcement is duplicated in two handlers and omitted by `market-system

**Finding (source-verified).** Spoilage enforcement is duplicated in two handlers and omitted by `market-system.ts:1185` and `markets-specialty.ts:995`; the single authoritative gate `finishedGoodSaleGate:423` lacks the clause, so future callers inherit the gap. A new `gradedLotSaleGate:334-360` returns `EXPIRED_PRODUCT` for graded crop lots via `gradedSpoiled`, but it is keyed to `isGradedLotId(lot.id)` and does **not** cover `processed_*` lots.

**Fix.** Move the `batch.spoiled` check into `finishedGoodSaleGate` as an `EXPIRED_PRODUCT` block (mirroring `gradedLotSaleGate`) and delete the two handler-level duplicates so every caller is covered by one authority.

**Positive regression scenario (proposed).** Call the gate on a spoiled `processed_*` lot and assert a non-null spoilage block.

**Negative regression scenario (proposed).** Call it on a fresh, traceable, non-withdrawn lot and assert `null`.

### F10-03 — Low — `valueAddedAlerts:1419-1432` emits only after a batch has spoiled (`if (spoiled === 0) ret

**Finding (source-verified).** `valueAddedAlerts:1419-1432` emits only after a batch has spoiled (`if (spoiled === 0) return []`), with no pre-expiry deadline, `requires` or `enablingTool`, so the selling window cannot be acted on in advance.

**Fix.** Publish a pending-expiry alert for batches within a documented number of days of `produced + shelfLifeDays`, with `enablingTool:'sell_direct'` and days remaining.

**Positive regression scenario (proposed).** A batch 5 days from expiry produces an actionable alert before spoilage.

**Negative regression scenario (proposed).** A fresh batch produces no alert; a spoiled batch produces the existing finance notice.

## Resolved since the prior audit

- **`record_isolation` no-writer resolved** — live writer at `markets-specialty.ts`.

- **Duplicate mint path resolved** — `processValueAddedBatch` rejects with `DUPLICATE_BATCH`.

- **Shelf-life write-down resolved** — cash-neutral losses/inventory entry posted in `advanceProcessingNight`.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`. Changed files: `src/farmbench/engine/value-added-processing.ts`, `src/farmbench/engine/postharvest.ts`, `src/farmbench/tools/registry/markets-specialty.ts`, `src/farmbench/engine/market-sale-paths.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.

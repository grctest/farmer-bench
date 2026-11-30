# Verification — value-added + direct-marketing farmer

## Method

Source-only re-derivation from direct reads of `src/` and `lat.md/` at current HEAD `b170effb` (2026-11-28). Design docs used as implementation map: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, plus `crop-operations.md`, `marketing-channels.md`, `enterprise-economics.md`, `events-markets.md`, `compliance-trade.md`, `livestock-systems.md`, `finance.md`, `finance-night.md`, `tool-domains.md`. No `plans/`, `deferred/`, tests or `.cache` as authority.

## Evidence classes applied

| Class | Used for |
|---|---|
| source-verified | All stage traces, F10-01/02/03, resolved-status re-checks. |
| committed-artifact | `lat.md`/CHANGELOG remediation claims; catalog line definitions. |
| runtime-probed | **None** — no authorized dispatcher probe. |
| historical | Earlier v6 folder, leads only. |

## Recorded persona parameters

Seed `3`, ruleset `standard`, opening `default crop farm`, horizon `365 days (yearIndex 0)`. No `bun test`, full check chain, live model or fixed-seed season run.

## Direct source comparison that establishes F10-01

- `markets.ts:152-155` and `market-channels.ts:661-667`: explicit `batches.some(b => b.outputLotId === lot.id && b.spoiled)` → `EXPIRED_PRODUCT`.
- `markets-specialty.ts:994-995`: only `finishedGoodSaleGate(state, lot, state.clock)`.
- `finishedGoodSaleGate` (`value-added-processing.ts:423-457`): checks graded lineage, `traceabilityComplete` and withdrawal only; returns `null` otherwise.
- `gradedLotSaleGate` (`:334-360`) handles `gradedSpoiled` but is keyed to `isGradedLotId`, not `processed_*`.
- `advanceProcessingNight:834` sets `batch.spoiled = true` (`:898-902`) and haircuts `lot.valueCents` (`:883-892`), but sets no field `finishedGoodSaleGate` reads. Therefore the specialty path has no spoilage block. This is a source-level parity defect, not a runtime inference.

## Re-check of prior findings

| Prior item | Current status | Basis | Evidence |
|---|---|---|---|
| Specialty spoiled-lot sale (F10-01) | **Open** | direct outlet comparison | source-verified |
| Spoilage gate duplication (F10-02) | **Open** | `finishedGoodSaleGate:423` lacks clause | source-verified |
| Post-expiry-only alert (F10-03) | **Open** | `valueAddedAlerts:1419` | source-verified |
| IP isolation no writer | **Resolved** | `markets-specialty.ts:726` | source-verified |
| Duplicate batch mint | **Resolved** | `DUPLICATE_BATCH` guard at `:602-605` | source-verified |

## Limits

No runtime success is asserted. Source reasoning establishes the outlet-parity defect and the live processing/settlement wiring; it cannot prove a sale settles, a write-down posts at runtime, or that the enterprise pays back over two cycles. **Economic verdict: Not verifiable.**

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`; changed files `src/farmbench/engine/value-added-processing.ts`, `src/farmbench/engine/postharvest.ts`, `src/farmbench/tools/registry/markets-specialty.ts`, `src/farmbench/engine/market-sale-paths.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.

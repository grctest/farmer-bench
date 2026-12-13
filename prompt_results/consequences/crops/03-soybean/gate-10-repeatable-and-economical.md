# Gate 10 - Repeatable and economical (soybean)

**Verdict: Pass (source-only).** A second soybean season is source-coherent:
the year rollover keeps state, the rotation helpers read the bounded history,
and guard paths return safe defaults. Runtime repetition was not executed.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Two-season loop: plant, tend, harvest/skip, rollover, replant. |
| Registration and availability predicate | `TOOL_REGISTRY`; `clock.ts#advancePhase`; season orchestration in `src/farmbench/season/*`. |
| Handler | `tick.ts#runTick`; `crop-completion.ts`; `market-system.ts`. |
| Engine mutation | Per-season stand/lot/history/soil/ledger updates. |
| Scheduler/Night caller | `tick.ts#runTick`, `observe.ts#buildObservation`. |
| Persisted state | Same as gates 5 and 9. |
| Observation/alert | Deadline and in-season alerts (gate 6). |
| Recovery action | Replant/dry/sell. |
| Buyer/disposal gate | `settledLotPriceCents`. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `crop-quality.ts#specialtyCropEconomicsBand` (:1815) with `soybean: { yieldSpread: 0.13, costSpread: 0.09 }` (:1808); `calibrated-finance.ts#RMA_CROP_PROFILES.soybean` (:161), `FSA_CALIBRATED_REFERENCE_CENTS.soybean` (:283); `field-history.ts#withFieldHistory`; `clock.ts#advancePhase`. |
| Evidence class | source-verified; economics magnitudes committed-artifact/provisional. Runtime not re-probed. |

## Guard-path behavior

- A missing crop definition returns `UNPRICED_CROP` instead of a silent
  harvest (`registry-work-order-harvest.ts` :305).
- A field with no history yields rotation factors of exactly 1, so the first
  soybean season is neutral rather than accidentally credited.
- A stand that is not mature returns `CROP_NOT_MATURE`; a failed stand returns
  `CROP_FAILED` with a terminate-before-replant reason.
- Price lookups fall back to the catalog spot reference; a null market price
  refuses the sale rather than minting one.

## Cost versus viability

Seed, fuel, drying, storage and insurance costs are real ledger lines; yield
and price are state-derived. The support cost (insurance premium, storage,
drying) is separate from whether the season is viable. The audit did not find
a harness fault in the source paths, but a two-season execution was not run
(not re-probed).

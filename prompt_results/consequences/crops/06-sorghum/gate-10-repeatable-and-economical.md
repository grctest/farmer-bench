# Gate 10 - Repeatable and economical (sorghum)

**Verdict: Pass (source-only).** A second sorghum season is source-coherent; the runtime loop was not executed.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Two-season loop: plant, tend, harvest/skip, rollover, replant. |
| Registration and availability predicate | `TOOL_REGISTRY`; `clock.ts#advancePhase`; season orchestration. |
| Handler | `tick.ts#runTick`; `crop-completion.ts`; `market-system.ts`. |
| Engine mutation | Per-season stand/lot/history/soil/ledger updates. |
| Scheduler/Night caller | `tick.ts#runTick`, `observe.ts#buildObservation`. |
| Persisted state | Same as gates 5 and 9. |
| Observation/alert | Gate 6 alerts. |
| Recovery action | Irrigate/spray/dry/sell. |
| Buyer/disposal gate | `settledLotPriceCents`. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `crop-quality.ts#specialtyCropEconomicsBand` (`sorghum` row `{ yieldSpread: 0.18, costSpread: 0.12 }` :1811); `NON_RMA_FINAL_PLANTING_DAYS.sorghum = 170`; `CONTRACT_DISCOUNTED_CROPS` does not include sorghum (contract mode, factor 1). |
| Evidence class | source-verified; economics committed-artifact/provisional. Runtime not re-probed. |

## Guard-path behavior

- Harvest before maturity -> `CROP_NOT_MATURE`; failed stand -> `CROP_FAILED`;
  no stand -> `NO_CROP`.
- A null market price refuses the sale; a caller price cannot mint cash.
- No RMA profile for sorghum; final planting is the non-RMA day 170, and the
  replant trigger is guarded by `hasReplantTriggerForCrop` (no sorghum row).
- The drought path always resolves to `overall`, so no stage lookup can throw.

## Cost versus viability

Seed, N, irrigation, fuel, drying and storage are real ledger lines; grain
revenue is state-derived. Support cost is separate from viability. No harness
fault was found in source; a two-season execution was not run (not re-probed).

# Gate 5 - Persistent (oats)

**Verdict: Pass for soil, history and lots; Partial for carryover evidence.**

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Year rollover via clock advance; storage/sale; next-season planting. |
| Registration and availability predicate | `TOOL_REGISTRY`; `clock.ts#advancePhase` (:104-129). |
| Handler | `tick.ts#runTick`; `agronomy.ts`; `market-system.ts`. |
| Engine mutation | No field reset at rollover; stand and lots persist. |
| Scheduler/Night caller | `tick.ts#runTick`. |
| Persisted state | `cropStand`, `fieldHistory` (4-season ring), soil, grain/straw lots, ledger/finance. |
| Observation/alert | Unharvested marker never fires for oats. |
| Recovery action | Harvest, terminate, dry, sell. |
| Buyer/disposal gate | `settledLotPriceCents`. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `field-history.ts#withFieldHistory` (:24-49), `#hasUnharvestedHistoryMarker` (:728), `#UNHARVESTED_HISTORY_MARKERS` (:710); `crop-completion.ts` terminate (:1721). |
| Evidence class | source-verified. Runtime not re-probed. |

## Boundary assertions (source-derived)

- Stand stage, GDD and quality history are field state and survive the year
  rollover; nothing clears them.
- Seedbank, pathogen pressure, soil nutrients and lot moisture/grade persist.
- A failed stand persists as `stage: 'failed'` and produces no grain or straw.
- An unharvested oats year leaves no marker or history row (the only planting
  row writer is uncalled), so the next season is not penalized.
- Terminating the stand deletes the evidence for free.

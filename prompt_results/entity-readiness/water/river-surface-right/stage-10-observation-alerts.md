# Stage 10 — Observation and alerts

Verifies status tools disclose limit, litres, drought cut and next tool.

| Claim | Evidence | Class |
|---|---|---|
| Right/litres/drought | `tools/registry/water.ts#get_water_status:164-201` returns `remainingLitres`, `droughtSeverity`, `availabilityFactor` per source | source-verified |
| Window advice | `irrigationWindowAdvice` per field (`:189-199`) | source-verified |
| Winterisation/burst omitted | primary status tool has no such fields — RS-02 | source-verified |
| Secondary disclosure | `fieldWaterBudgetView` (`observability.ts:566`) and `observe-alerts.ts:947-948` disclose due/overdue winterisation and burst | source-verified |
| Hidden scarcity | none — right cap and remaining litres explicit | source-verified |

**Trace:** `get_water_status`/`fieldWaterBudgetView`/`buildObservation` → enabling tools (`buy_water_right`, `winterise_irrigation`, `repair_burst_pipe`). RS-02 leaves primary readout partial.
**Verdict:** PARTIAL — RS-02.

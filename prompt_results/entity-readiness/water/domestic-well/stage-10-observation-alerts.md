# Stage 10 — Observation and alerts

Verifies status tools disclose limit, remaining litres, drought cut, deadlines and next tool.

| Claim | Evidence | Class |
|---|---|---|
| Right/litres/drought | `tools/registry/water.ts#get_water_status:164-201` returns `rights[].remainingLitres`, `droughtSeverity`, `sources[].availabilityFactor` | source-verified |
| Window advice | `irrigationWindowAdvice` per field (`:189-199`) | source-verified |
| Winterisation/burst omitted | primary status tool has no `winterisationStatus`/burst fields — WA-02 | source-verified |
| Secondary disclosure | `fieldWaterBudgetView` (`observability.ts:566`) and `observe-alerts.ts:947-948` disclose due winterisation and burst with enabling tools | source-verified |
| Hidden scarcity | no hidden right cap; remaining litres are explicit | source-verified |

**Trace:** `get_water_status`/`fieldWaterBudgetView`/`buildObservation` → enabling tools (`buy_water_right`, `winterise_irrigation`, `repair_burst_pipe`). WA-02 leaves the primary readout partial.
**Verdict:** PARTIAL — WA-02.

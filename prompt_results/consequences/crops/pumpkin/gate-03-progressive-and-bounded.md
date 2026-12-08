# Gate 3 — Progressive and bounded (pumpkin)

Verdict: **Partial (frost bounded; chilling/holding not fully verified).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Night tick / holding. |
| Handler | `pumpkinFrostInjuryPct`; `advanceStoredCropQuality`; `postharvestProduceGrade`. |
| Engine mutation | Frost injury `min(40, nights*4)` (`crop-quality.ts:2128`). |
| Scheduler/Night caller | Market Night pass (not traced). |
| Persisted state | Lot quality, grade. |
| Observation/alert | Partial. |
| Recovery | Re-cool / sort. |
| Buyer/disposal gate | Grade discount. |
| Ledger/NAV | Not traced. |
| Source symbol | `pumpkinFrostInjuryPct`. |
| Evidence class | source-verified for frost; storage decay not re-probed. |

The catalog's 7–14 day holding life and sub-10 °C chilling risk are in the produce profile notes
(`grain-handling.json:260`) and are consumed live: `advanceStoredCropQuality` calls
`produceHoldingLoss` for produce lots, persists the chilling share and cuts lot value
(`crop-quality.ts:1367-1412`, `:753-801`). The grain wet-holding clock does not apply to pumpkin:
`wetHoldingClockAtHarvest` requires a safe-storage moisture the produce profile does not publish
(`drying.ts:1275-1283`).

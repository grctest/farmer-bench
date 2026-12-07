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
(`grain-handling.json:260`); a live clock beyond the exported status was not confirmed.

# Gate 4 — Propagating

Verdict: **Not verifiable** (no probe).

| Trace field | Value |
|---|---|
| Within batch | `advanceHerdDisease` → `withinHerdPrevalencePct` grows via `withinHerdIncidencePct` (`lat.md/livestock-systems.md:43`). **committed-artifact** |
| Batch → load | one processing load is shared, so a rejected batch affects other lots (`processorDeliveryAcceptance`, livestock-processing.ts:964). **source-verified** for the gate, coupling **not verified** |
| Pen → pen | `neighbourIntroductionMultiplier` documented (`lat.md/livestock-systems.md:33`); not re-read. |
| Crew / water | shared worker and water points not verified. |
| HPAI | realism-only natural draw behind `poultryHpaiDrawEnabled` (`lat.md/livestock-systems.md:107`). **committed-artifact** |
| Evidence class | mixed as tabulated. |

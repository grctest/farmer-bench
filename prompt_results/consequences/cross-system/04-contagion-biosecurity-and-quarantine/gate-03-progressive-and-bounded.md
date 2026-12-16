# Gate 3 - Progressive and bounded

**Verdict: PASS**

- Evidence class: source-verified for the bounds read; committed-artifact for SEIR detail.
- Prevalence: `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` grows `withinHerdPrevalencePct` by seeded incidence and subtracts a 0.1 recovery decay; `src/farmbench/engine/livestock-cohorts.ts#withinHerdIncidencePct` bounds contacts through `#WITHIN_HERD_CONTACT_CAP` (2), with quarantine/treatment halving and vaccination reducing.
- Mortality: `src/farmbench/engine/livestock-tick.ts#withinHerdMortalityFor` is capped and applies only on Night in herd detail (function at line 162, call at 1213).
- Withdrawal: `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` = `max(0, startedTick + withdrawalTicks - currentTick)`; no clamp can go negative.
- Processor capacity: `src/farmbench/engine/livestock-processing.ts#processorCapacityGate` bounded by persisted slots.
- Apiary hold: `#lotHoldActive` is a tick comparison.
- No instant reset found: clearance requires expiry, verified re-sample or disposal (see F-04-01 for the verification gap).

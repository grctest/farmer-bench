# Gate 9 - Settled and durable

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Ledger/NAV: `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`.
- Once-only: repair/pipe markers, claim keys (`src/farmbench/engine/insurance-engine.ts#preventedPlantingClaimKey`, `#preventedPlantingPaidKey`).
- **Gap F-10-01 (Medium)**: live hazard-band enforcement is opt-in. `src/farmbench/engine/run-config.ts#liveHazardTriggersEnabledFor` returns true only when `runConfig.liveHazardTriggersEnabled === true`, and `src/farmbench/engine/events.ts#createEventSystem` checks the July-only heat-dome band and the derecho wind band only when that flag is set (lines around 771-826). A default run can therefore arm a heat dome outside July or a derecho below the provisional wind band; event magnitude then settles from the catalog severity.
- **Low F-10-02**: the declared extreme triggers (75 mph; 35 C for 5 July days) are unreachable under the live generator and are disclosed as aspirational metadata (`src/farmbench/engine/calibrated-weather.ts#aspirationalExtremeIds`, `#extremeTriggerBasis`).
- No double-posted event or claim was found in the sampled paths.

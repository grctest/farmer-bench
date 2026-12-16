# Gate 3 - Progressive and bounded

**Verdict: PASS**

- Evidence class: source-verified.
- Compounding is clamped: `src/farmbench/engine/machinery.ts#breakdownHazard` (cap 0.25 standalone, uplifted total capped 0.6 by `#machineBreakdownProbability`); `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` clamps 0..100; `src/farmbench/engine/community.ts#driftComplaintRisk` wind factor capped 1.5 and proximity `1/(1+d^2)`; `src/farmbench/engine/soil.ts#advanceWeedSeedbank` 0..1.
- Repeated exposure compounds: wet holding hours accumulate; co-stored contagion is capped by `CO_STORAGE_CONTAGION_SHARE` (committed-artifact); pest pressure is capped (`src/farmbench/engine/pests.ts#PEST_PRESSURE_CAP_BASIS_POINTS`).
- No instant arbitrary reset found: `#clearWetClockIfDry` only clears once moisture is at or below the catalog safe ceiling; machine condition only falls or is paid back in bounded repair gain.

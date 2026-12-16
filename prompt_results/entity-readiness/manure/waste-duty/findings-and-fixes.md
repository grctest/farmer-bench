# Findings and fixes: waste duty

Evidence: source-verified. No runtime probe.

## F-01 (Medium) Pollution rider is priced but not obtainable in play

- Where: `src/farmbench/engine/waste-system.ts#pollutionLiabilityCents` (`:887-900`) and `#pollutionRiderPremiumCents`; the live inspection path supplies no rider (`lat.md/environmental-systems.md#Waste handling`).
- Why it matters: the liability cap the helper supports can never apply, so the "rider" is dead economics for the agent.
- Fix: expose a rider purchase action (premium via `pollutionRiderPremiumCents`) or remove the rider parameter and document the full-penalty path.
- Positive regression: buying the rider lowers a spill liability up to its cap.
- Negative regression: without the rider the full penalty is charged.

## F-02 (Low) One fixed collection cadence for every duty

- Where: `WASTE_COLLECTION_INTERVAL_DAYS = 7` (`:38`), `wasteCollectionDue` (`:121`).
- Why it matters: used oil, batteries, dead stock and containers have different statutory clocks in reality; the model uses one 7-day cycle plus separate dead-stock hours.
- Fix: key the interval by `WasteDutyKind` (with 7 days as the default) and publish it in the status readout.
- Positive regression: each duty reports its own interval.
- Negative regression: the default duty keeps 7 days.

## F-03 (Low) Invariant hardcodes storage caps

- Where: `src/farmbench/engine/state/manure-invariants.ts`.
- Fix: assert the exported caps from `manure-storage.ts:111-113`.
- Positive regression: a state at the exported caps validates.
- Negative regression: one over the cap is rejected.

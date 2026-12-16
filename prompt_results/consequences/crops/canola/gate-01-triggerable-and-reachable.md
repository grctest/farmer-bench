# Gate 1 — Triggerable and reachable (canola)

Verdict: **Pass (source-derived; not re-probed).**

- Plant/late plant: `plant_field` (public, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`); Mar 15–Apr 15 window (`canola.json`); non-blocking `outsideCatalogWindowWarning` (`src/farmbench/tools/work-order-planning.ts:267`).
- Crust/frost: `soilTemperatureGate`/`calibratedPlantingSoilTempGate`, `crustingEmergenceLossFraction` (`src/farmbench/engine/timing-curves.ts`), and the canola-specific crust alert deadline `canolaCrustAlertDeadlineRunDay` (`src/farmbench/engine/observe-alerts.ts`).
- No hives: hive placement is an agent action (`manage_bees`); pollination consumed via `pollinationSensitivity` (`src/farmbench/engine/bees.ts`) and `beeHazardYieldFactor` (`src/farmbench/engine/crop-quality.ts`).
- Shatter/no harvest: harvest is agent-initiated; `shatterLossFactor` prices late standing.
- Damp bin: `store_grain`/`manage_storage` + `binEntryAllowed` (`src/farmbench/engine/drying.ts:1860`).

Persisted state: stand, lot. Observation: field/storage alerts. Recovery: replant, hive, spray, drying. Buyer: `settledLotPriceCents`. Ledger/NAV: `postLedgerEntry`, `computeNav`. Evidence: source-verified.

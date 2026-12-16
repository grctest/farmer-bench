# Gate 1 — Triggerable and reachable (soybean)

Verdict: **Pass (source-derived; not re-probed).**

- Plant/late plant: `plant_field` (public, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`) with non-blocking `outsideCatalogWindowWarning` (`src/farmbench/tools/work-order-planning.ts:267`); Soybean optimum May 20–Jun 5 from `soybean.json`.
- Frost/snow: `plantingFrostStandFails` (`work-order-planning.ts:356`) and `evaluateCropKillGates` (`src/farmbench/engine/crop-kill-gates.ts`).
- Pollination/heat: `pollinationSensitivity` (`src/farmbench/engine/bees.ts`) and `beeHazardYieldFactor` (`src/farmbench/engine/crop-quality.ts`) are reachable from hive state and flowering sprays.
- No harvest: harvest is agent-initiated (`createHarvestWorkOrder`).
- Wet bin: `store_grain`/`manage_storage` + `binEntryAllowed` (`src/farmbench/engine/drying.ts:1860`) bound by `authorizeStorageEntry` (`src/farmbench/engine/infrastructure-assets.ts:2137`).
- Food-grade gate: `SPECIALTY_CROP_IDS`/`specialtyIdentityGates` in `src/farmbench/engine/specialty-contracts.ts`.

Persisted state: stand, bee hazard, `infectionPressure`, inventory lot, rotation history. Observation: field/pollination/grain alerts. Recovery: replant, spray, drying. Buyer: `settledLotPriceCents`. Ledger/NAV: `postLedgerEntry`, `computeNav`. Evidence: source-verified.

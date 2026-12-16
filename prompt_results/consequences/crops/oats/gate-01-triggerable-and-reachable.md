# Gate 1 — Triggerable and reachable (oats)

Verdict: **Pass (source-derived; not re-probed).**

- Plant/late plant: `plant_field` (public, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`), Mar 20–Apr 25 window (`oats.json`), non-blocking `outsideCatalogWindowWarning` (`src/farmbench/tools/work-order-planning.ts:267`).
- Frost/snow: `plantingFrostStandFails` (`work-order-planning.ts:356`) with the 4.4 °C base/gate, and `evaluateCropKillGates` (`src/farmbench/engine/crop-kill-gates.ts`).
- Drought/heat: ET-deficit path via small-grain Ky (`src/farmbench/engine/yield.ts:202`) and `floweringHeatYieldFactor`.
- Wet harvest/no harvest: harvest is agent-initiated; moisture and rain effects come from `harvest-moisture.ts`.
- Damp bin: `store_grain`/`manage_storage` + `binEntryAllowed` (`src/farmbench/engine/drying.ts:1860`).
- Nurse-crop termination: `plant_intercrop`/`terminate_intercrop` (`src/farmbench/tools/registry/intercropping.ts`).

Persisted state: stand, inventory lots. Observation: field/grain alerts. Recovery: replant, spray, drying. Buyer: `settledLotPriceCents`. Ledger/NAV: `postLedgerEntry`, `computeNav`. Evidence: source-verified.

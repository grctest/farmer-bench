# Gate 1 — Triggerable and reachable (winter_wheat)

Verdict: **Pass with a horizon caveat (source-derived; not re-probed).**

- Autumn plant: `plant_field` (public, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`), window Aug 25–Oct 5 (`winter_wheat.json`), non-blocking `outsideCatalogWindowWarning` (`src/farmbench/tools/work-order-planning.ts:267`).
- Winterkill/frost: `plantingFrostStandFails` (`work-order-planning.ts:356`) and `evaluateCropKillGates` (`src/farmbench/engine/crop-kill-gates.ts`).
- Unmet vernalization: reachable by planting late/warm autumn; `vernalizationProgress`/`vernalizationSatisfied` (`src/farmbench/engine/phenology.ts:1063,1085`) gate flowering.
- Missed Feekes spray: `spray_field` is public; skipping is an omission.
- Harvest: `createHarvestWorkOrder`; the window is Jul 5–20 of the following year. `HARVEST_HORIZON_REQUIREMENTS.winter_wheat = 730` (`src/farmbench/engine/run-config.ts:96-98`) and `harvestHorizonDaysForCrop` returns 730 (`src/farmbench/tools/registry-work-order-harvest.ts:195-199`); the planting tool reports `requiredHorizonDays` and a `>365` warning (`src/farmbench/tools/registry-work-order-planting.ts:2219-2227`). In a run capped at 365 the harvest is unreachable, which is disclosed rather than silent.
- Damp bin: `store_grain`/`manage_storage` + `binEntryAllowed` (`src/farmbench/engine/drying.ts:1860`).

Persisted state: stand + `vernalizationHours`, grain/straw lots. Observation: field/grain alerts. Recovery: Feekes spray, drying. Buyer: `settledLotPriceCents`. Ledger/NAV: `postLedgerEntry`, `computeNav`. Evidence: source-verified.

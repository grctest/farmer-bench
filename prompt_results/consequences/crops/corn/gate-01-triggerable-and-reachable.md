# Gate 1 — Triggerable and reachable (corn)

Verdict: **Pass (source-derived; not re-probed).**

Every omission in the corn chain is reachable through a public tool or the Night path:

- Plant out of window: `plant_field` accepts any day; `outsideCatalogWindowWarning` (`src/farmbench/tools/work-order-planning.ts:267`) is a non-blocking warning and late planting takes `calibratedPlantingYieldFactor`/`PLANTING_SLOPES` loss. Registration: `field_work` domain, `plant_field` entry in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; dispatch via `src/farmbench/runner/dispatcher.ts#invokeTool`.
- Frost stand failure: `plantingFrostStandFails` (`src/farmbench/tools/work-order-planning.ts:356`) draws on the `planting.frost` RNG stream during planting; `frostKillFactor` prices frost at later stages through `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`.
- Post-window planting: `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR` void insurance after `FINAL_PLANING_DAYS`; the order is still accepted with `void_uninsured` fitness.
- Missed spray/scout: `spray_field` and `scout_field` are public; skipping them leaves `advancePestPressure` (`src/farmbench/engine/pests.ts`) running from `src/farmbench/engine/agronomy.ts:940`.
- Never harvest: harvest is an agent-initiated work order (`createHarvestWorkOrder`, `src/farmbench/tools/registry-work-order-harvest.ts`); nothing auto-harvests an unharvested stand.
- Wet bin: `store_grain`/`manage_storage` entry plus `binEntryAllowed` (`src/farmbench/engine/drying.ts:1860`) bound to storage state in `src/farmbench/engine/infrastructure-assets.ts:2137`.

Persisted state: field `cropStand`, `infectionPressure`, `weedSeedbank`, inventory lots. Observation: `get_field_status`, grain/storage alerts. Recovery: replant, spray, drying/aeration. Buyer/disposal: `settledLotPriceCents`/`buildSettlementTicket`. Ledger/NAV: `postLedgerEntry`, `computeNav`.

Evidence: source-verified. A helper-only claim (catalog window) is not counted: the catalog window is enforced through the live planting path in `src/farmbench/tools/registry-work-order-planting.ts`.

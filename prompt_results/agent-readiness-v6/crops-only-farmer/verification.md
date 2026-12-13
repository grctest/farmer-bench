# Verification

## Fixed evidence setup

- Seed: `1` (persona example). Current ruleset (`standard`). Opening scenario: "standard
  diversified farm". Horizon: 365 days.
- No dispatcher probe, harness run, `bun test`, full check chain or live model provider was
  used. Runtime behaviour is **not re-probed**; every claim is **source-verified** from the
  current tree.

## Environment notes

- One broad recursive `grep` over `src/` for a single symbol exceeded the 120 s command
  timeout; it was retried as a narrow search over the owning directories and succeeded.
  Environment/tooling limitation, not a source finding. No EIO was returned.

## What was verified

- Scheduler work-order lifecycle: `src/farmbench/engine/scheduler/index.ts:2400-2470`,
  `:1112`; `src/farmbench/engine/scheduler/work-orders.ts:1184`, `:1320`;
  `src/farmbench/tools/registry-work-orders.ts:2485-2635`.
- Scheduler Night wiring: `src/farmbench/engine/systems.ts:172`;
  `src/farmbench/engine/labor-system.ts:590-600`.
- Harvest/storage: `src/farmbench/engine/crop-completion-harvest.ts:430-520`,
  `:1565-1580`, `:1650-1690`; `src/farmbench/engine/drying.ts:1890-1970`;
  `src/farmbench/tools/registry/storage.ts:2340-2500`.
- Marketing: `src/farmbench/tools/registry/markets-tool-sell-spot.ts:180-840`;
  `src/farmbench/tools/registry/market-sale-redirect.ts:1-70`;
  `src/farmbench/engine/marketing-contracts.ts:409-700`.
- Inputs: `src/farmbench/tools/registry/inputs.ts:158-260`;
  `src/farmbench/engine/observe.ts:301`, `:3787`.
- Reference economics: `src/farmbench/runner/lifecycle-drivers.ts:300-330`,
  `:690-720`.
- Grid/zone gating: `src/farmbench/engine/spatial/grid-tick.ts:1-40`, `:347-351`;
  `src/farmbench/engine/scenario.ts:240-300`.

## What could not be verified

- The actual seed-1 crops-only run: yields, prices, cash, inventory and NAV. No runtime probe was authorized.
- Tending tools (`scout_field` beyond registration, spray label/REI, `manage_water_ops`,
  `set_tillage_system`, `terminate_crop`) at their state mutations.
- Elevator settlement, haul freight and limit orders at posting.
- Full schema parity for every work-order action/alias.

## Queries used

- `grep` over `src/farmbench` for `createWorkOrder`, `advanceWorkOrder`,
  `completeWorkOrder`, `isOrderCoverageComplete`, `runScheduler`,
  `maybeActivateCropWorkOrder`, `applyCropWorkOrderCompletion`,
  `applyFieldOperationCompletion`, `harvestToInventory`,
  `estimateFieldHarvestMoisturePct`, `estimateDrying`, `MAX_DRYING_AIR_TEMP_C`,
  `publishedTestWeightBandForCrop`, `storageCapacityAvailable`, `sellSpotToolEntries`,
  `cropSaleRedirectFor`, `scheduleHaulBooking`, `rankHaulDestinations`,
  `buildSettlementTicket`, `settledLotPriceCents`, `resolveRunConfig`, `runTick`,
  `assertStateInvariants`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`,
  `gridTickEnabled`, `crops_only`.
- Direct reads of the cited files and of the listed `lat.md` sections.
- `lat search` / `lat locate` returned no sections in this workspace during the run, so
  direct reads and `grep` were used instead.

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | all 5 findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Prior-audit notes checked

- `PERSONA_CRITICAL_OPPORTUNITY_IDS` and the seed-reservation fix (CRO-04, resolved) were not re-examined in depth here.
- CRO-01 (no fixed-seed crops-only margin) remains open: the reference band still sits near 0.35x opening NAV.
- CRO-03 (zone VRI requires `realism_v1`) is confirmed from `grid-tick.ts` and `scenario.ts`.

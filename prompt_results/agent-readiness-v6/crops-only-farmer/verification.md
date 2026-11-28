# Verification — crops-only farmer

**Audit date:** 2026-11-28. **Method:** source-first re-derivation from current `src/farmbench/**`, current non-test `lat.md/*.md`, `README.md` and `CHANGELOG.md`; prior reports consulted only after current findings were formed.

## Evidence classes
- **source-verified** — direct current-source read with cited symbol.
- **committed-artifact** — dated published reference.
- **runtime-probed** — none (no operator authorization).
- **historical** — prior audit only.

## Recorded settings
Seed 1 (reference also seeds 2–3), `standard` ruleset with `realism_v1` opt-in for zones, crop-enabled opening state, 365-day horizon.

## Verified this run
- Work-order chain: `scheduler/work-orders.ts#createWorkOrder/#advanceWorkOrder/#completeWorkOrder/#isOrderCoverageComplete`, `scheduler/index.ts#runScheduler`, `registry-work-orders.ts#maybeActivateCropWorkOrder`, `scheduler/carry-over.ts#autoResumeDecision/#applyResumeCancel`.
- Schema/registry parity: `registry/field-work.ts#fieldWorkToolEntries`, `registry-work-order-planting.ts`, `registry-work-order-harvest.ts`, `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- Completion/settlement: `crop-completion.ts#applyCropWorkOrderCompletion`, `crop-operations.ts#applyFieldOperationCompletion`, `harvest.ts#harvestToInventory`, `harvest-moisture.ts`, `drying.ts#estimateDrying`, `storage-logistics.ts#storageCapacityAvailable`.
- Marketing: `markets-tool-sell-spot.ts#sellSpotToolEntries`, `market-sale-redirect.ts#cropSaleRedirectFor`, `logistics.ts#scheduleHaulBooking` (helper only), `elevator.ts#buildSettlementTicket`, `market-sale-paths.ts#settledLotPriceCents`.
- CRO-04 fixed: `observe.ts#selectObservedOpportunities` + `profit-opportunities.ts#visibleProfitOpportunities`.

## Not run
No `bun test`, full check chain, live model, or dispatcher run. No runtime-probed claims. Source inspection proves wiring and can prove impossibility arithmetic; it cannot prove dispatcher success.

## Scope guardrails honoured
Animals/bees/orchard/greenhouse/processing/employee trees excluded except as capacity inputs; home life and succession excluded.

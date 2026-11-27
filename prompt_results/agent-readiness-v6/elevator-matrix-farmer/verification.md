# Verification

Documents and symbols consulted for the elevator-matrix persona.

**Audit frame:** seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Evidence classes used

- **source-verified** — derived by direct reads of current `src/` files in this snapshot.

- **committed-artifact** — root README/CHANGELOG or published reference files; dated evidence only.

- **historical** — earlier audit folders, consulted only as leads after source analysis.

- **runtime-probed** — none; no probe was authorized or performed.

## Design documents read

- `lat.md/marketing-channels.md`
- `lat.md/crop-operations.md`
- `lat.md/crops.md`
- `lat.md/events-markets.md`
- `lat.md/community-welfare.md`
- `lat.md/finance.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tool-domains.md`
- `lat.md/tools.md`
- `lat.md/navigation.md`
- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- root `README.md`, root `CHANGELOG.md`

## Source files read / symbol-traced

- `tools/registry/logistics.ts`
- `tools/registry/markets-tool-sell-spot.ts`
- `tools/registry/markets.ts`
- `tools/registry/market-channels.ts`
- `tools/registry/market-sale-redirect.ts`
- `tools/input-schema-fallbacks.ts`
- `tools/registry.ts`
- `runner/tool-validation.ts`
- `runner/dispatcher.ts`
- `engine/elevator.ts`
- `engine/market-sale-paths.ts`
- `engine/markets.ts`
- `engine/lender.ts`
- `engine/market-system.ts`
- `engine/reputation.ts`
- `engine/buyer-standing.ts`
- `engine/crop-completion.ts`
- `engine/storage-logistics.ts`
- `engine/observe.ts`
- `engine/state/invariants.ts`
- `engine/scoring.ts`

## Checks performed

- All 40 prompt §4 symbol/file pairs exist.
- Caller search: rankHaulDestinations→logistics.ts:798/950/1444 and sell-spot.ts:247; scheduleHaulBooking→sell-spot.ts:305; elevatorBuyerAlternatives→logistics.ts:521; destinationRealizedPriceCents→logistics.ts:812/1452; buildSettlementTicket→logistics.ts:824/1838; settledLotPriceCents→logistics.ts:1627 plus other outlets; applyDeliveryWindowMisses→market-system.ts:325.
- Caller price/basis/premium are ignored for real-lot `settle_elevator` and echoed in `ignoredArgs` (logistics.ts:1466-1473, 1951-1955); the no-lot calculator keeps them but posts no ledger entry.
- `elevatorSettlementWithReputation` (elevator.ts:1198) and `applyReputationTermsToSettlement` (:1184) have no production callers; live reputation flows through buyer-standing.ts:111-117 into `settledLotPriceCents`.
- No public `rank_haul_destinations` registry entry; ranking is exposed via `get_elevator_matrix`.

## Limits and unresolved checks

- No runtime probe of booked-slot consumption, queue deferral, SLOT_FULL alternatives or Night penalty clearing.
- No persona-specific 365-day net-of-haul profitability measurement.

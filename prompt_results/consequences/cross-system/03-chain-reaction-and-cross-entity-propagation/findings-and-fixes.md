# Findings and fixes

## Resolved since prior audit
No prior audit exists for this prompt id (`prompt_results/consequences/cross-system/03-...` was absent
before this run). Nothing to resolve or re-open.

## Critical
None.

## High
None.

## Medium

### F1 — Control-zone/standstill hop depends on caller distance for unlinked, non-avian herds
- **Where**: `src/farmbench/engine/livestock-sale-gate.ts#persistedZoneDistanceMiles` (`:385-398`), consumed at `:537-580`.
- **Caller chain**: `livestockSaleGate` → `persistedZoneDistanceMiles` → `insideStandstillRadius`/`insideControlZone`.
- **Persisted before/after**: no write on the read; distance comes from `premisesId`/`movements` or the caller.
- **Ledger/NAV effect**: an in-zone animal can be sold, understating quarantine liability and overstating NAV.
- **Evidence class**: source-verified.
- **Fix**: persist premises geolocation and derive distance from state; for an active zone with unresolved distance, return `CONTROL_ZONE_BLOCK` for every species, not only avian.
- **Positive regression**: linked premises 2 mi away → CONTROL_ZONE_BLOCK with zone `daysRemaining`.
- **Negative regression**: 30 mi away → OK; unresolved-distance avian → CONTROL_ZONE_BLOCK.

### F2 — Processor acceptance trusts caller booleans instead of persisted herd truth
- **Where**: `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` (`:964-999`).
- **Caller chain**: processor delivery handler → `processorDeliveryAcceptance`.
- **Persisted before/after**: the helper reads no herd/state ids; it accepts `clinicalSick`, `quarantined`, `withdrawalActive` as arguments.
- **Ledger/NAV effect**: a stale or missing argument can accept a quarantined or withdrawing animal, removing head and minting processor cash.
- **Evidence class**: source-verified.
- **Fix**: require the authoritative `LivestockSaleGateResult` (or the `HerdState`) and derive the booleans internally; reject if the gate result is absent or `allowed=false`.
- **Positive regression**: herd with active withdrawal → refused, no head removed.
- **Negative regression**: clean herd → accepted once.

## Low

### F3 — Honey skips the livestock lot-withdrawal block, relying on a separate apiary gate
- **Where**: `src/farmbench/engine/livestock-sale-gate.ts#livestockLotWithdrawalBlock` (`:237-238`) returns `null` for `honey_extracted`; hold truth lives in `food-safety.ts#apiarySaleBlocked` (`:954-969`).
- **Detail**: correct only if every honey outlet calls `apiarySaleBlocked`; if one outlet calls only the lot gate, honey bypasses the withdrawal hold.
- **Evidence class**: source-verified (the split); outlet coverage not fully traced.
- **Fix**: either route honey through the lot gate's `lotHoldUntilTick` or assert at each honey outlet that `apiarySaleBlocked` was consulted.
- **Positive regression**: honey bottled during withdrawal → refused at sale.
- **Negative regression**: clean honey → saleable.

### F4 — Implementation-map documents named by the contract are absent
- **Where**: `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md`.
- **Evidence class**: committed-artifact.
- **Fix**: restore them or update the contract's map.
- **Positive regression**: `lat check` resolves links.
- **Negative regression**: n/a.

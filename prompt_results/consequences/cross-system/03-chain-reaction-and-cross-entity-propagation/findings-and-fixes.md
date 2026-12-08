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
- **Re-verified**: `livestock-sale-gate.ts#persistedZoneDistanceMiles` (`:385-398`), consumed at `:537-580` (source-verified). Same shared-gate fix as `01 F1` and `04 F2`; apply once.
- **Improved fix**: also remove or demote `distanceToInfectedPremisesMiles` (`livestock-sale-gate.ts:284`), which currently overrides persisted distance at `:538-540` (no live caller passes it). See `01 NEW-01`.
- **Positive regression (added)**: linked herd 2 mi away with caller-supplied 30 → still CONTROL_ZONE_BLOCK.

### F2 (Medium -> Low) — Processor acceptance trusts caller booleans instead of persisted herd truth
- **Where**: `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` (`:964-999`).
- **Caller chain**: processor delivery handler → `processorDeliveryAcceptance`.
- **Persisted before/after**: the helper reads no herd/state ids; it accepts `clinicalSick`, `quarantined`, `withdrawalActive` as arguments.
- **Ledger/NAV effect**: a stale or missing argument can accept a quarantined or withdrawing animal, removing head and minting processor cash.
- **Evidence class**: source-verified.
- **Fix**: require the authoritative `LivestockSaleGateResult` (or the `HerdState`) and derive the booleans internally; reject if the gate result is absent or `allowed=false`.
- **Positive regression**: herd with active withdrawal → refused, no head removed.
- **Negative regression**: clean herd → accepted once.
- **Correction (Medium -> Low)**: both call sites run the authoritative `livestockSaleGate` on the same herd first and return on `!allowed` (`tools/registry/markets.ts:1419` before `:1636`; `tools/livestock/registry-livestock-depth.ts:517` before `:654`). Neither caller passes `clinicalSick`, `quarantined` or `withdrawalActive`, so the helper's disease checks never decide a live sale; the real defect is defense-in-depth drift in the helper contract, not a mintable bypass. Re-verified: `livestock-processing.ts:964-1024` (source-verified). Same issue as `04 F1`.

## Low

### F3 — Honey skips the livestock lot-withdrawal block, relying on a separate apiary gate
- **Where**: `src/farmbench/engine/livestock-sale-gate.ts#livestockLotWithdrawalBlock` (`:237-238`) returns `null` for `honey_extracted`; hold truth lives in `food-safety.ts#apiarySaleBlocked` (`:954-969`).
- **Detail**: correct only if every honey outlet calls `apiarySaleBlocked`; if one outlet calls only the lot gate, honey bypasses the withdrawal hold.
- **Evidence class**: source-verified (the split); outlet coverage not fully traced.
- **Fix**: either route honey through the lot gate's `lotHoldUntilTick` or assert at each honey outlet that `apiarySaleBlocked` was consulted.
- **Positive regression**: honey bottled during withdrawal → refused at sale.
- **Negative regression**: clean honey → saleable.
- **Re-verified**: the split exists (`livestock-sale-gate.ts:233-238`), but every traced honey outlet consults the apiary gate: `honeyTradeBlocked` at `tools/livestock/registry-livestock-sales.ts:464-468` and `tools/livestock/apiary.ts:34`, the harvest sell path at `tools/livestock/registry-apiary-harvest.ts:40`, and neighbour sales at `community.ts:399-405`; `apiarySaleBlocked` is `food-safety.ts:954-969` (source-verified). Severity stays Low: it is a single-authority fragility, not a current bypass.

### F4 — Implementation-map documents named by the contract are absent
- **Where**: `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md`.
- **Evidence class**: committed-artifact.
- **Fix**: restore them or update the contract's map.
- **Positive regression**: `lat check` resolves links.
- **Negative regression**: n/a.
- **Re-verified**: all four files are absent from `lat.md/` (directory listing plus per-file glob). The other named map files (`tool-catalog.md`, `tool-plumbing.md`, `tools.md`) exist.

## New findings (enhancement pass)

None. The remaining defect found in this area (caller distance overriding persisted zone distance) is recorded as `01 NEW-01` to avoid a duplicate ticket.

## Enhancement pass summary
- F1 Confirmed (source-verified) — shared with `01 F1` / `04 F2`.
- F2 Corrected (Medium -> Low) — sale gate precedes both call sites; defense-in-depth drift only. Shared with `04 F1`.
- F3 Confirmed (Low) — all traced honey outlets consult `apiarySaleBlocked`.
- F4 Confirmed (all four implementation-map docs absent).
- Counts: 3 confirmed / 1 corrected / 0 invalidated / 0 new.

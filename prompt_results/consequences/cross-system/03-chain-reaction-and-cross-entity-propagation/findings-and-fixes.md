# Findings and fixes

## Resolved since prior audit

The older run in this folder was read from git history as historical evidence and re-checked in current source:

| Prior id | Status | Current evidence |
|---|---|---|
| F1 control-zone/standstill distance hop | **Still open** | [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]]: caller distance at `:610`, persisted fallback [[src/farmbench/engine/livestock-sale-gate.ts#persistedZoneDistanceMiles]] (`:456`), avian-only unresolved fallback (`:641-655`) (now F1). |
| F2 processor acceptance trusts caller booleans | **Still open** | [[src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance]] (`:964-1024`) still takes `clinicalSick`/`quarantined`/`withdrawalActive` as inputs; both call sites run `livestockSaleGate` first (`markets.ts:1505`, `registry-livestock-depth.ts:528`) (now F2, Low). |
| F3 honey skips the lot-withdrawal block | **Still open** | `livestockLotWithdrawalBlock` returns `null` for `honey_extracted` (`livestock-sale-gate.ts:237-238`); traced outlets consult [[src/farmbench/engine/food-safety.ts#apiarySaleBlocked]] (`food-safety.ts:1008`) (now F3, Low). |
| F4 implementation-map docs absent | **Still open (coverage caveat)** | The four documents are absent from `lat.md/`; reported in the README coverage caveats. |

No prior finding was resolved in current source. No new finding was added: the remaining defects are the same shared-gate and defense-in-depth issues.

## Critical

None.

## High

None.

## Medium

### F1 — Control-zone/standstill hop depends on caller distance and skips unresolved non-avian herds

- **Where**: [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]] (`livestock-sale-gate.ts:456`, `:290`, `:610`, `:641-655`).
- **Caller chain**: `livestockSaleGate` → `distanceMiles = input.distanceToInfectedPremisesMiles ?? persistedZoneDistanceMiles(herd, activeZone)` → [[src/farmbench/engine/livestock-reportable.ts#insideStandstillRadius]]/[[src/farmbench/engine/livestock-reportable.ts#insideControlZone]].
- **Persisted before/after**: no write; distance derives from `premisesId`/`movements`, or from the caller value which takes precedence.
- **Ledger/NAV effect**: an in-zone animal can be sold, understating quarantine liability and overstating NAV; no fine posts.
- **Evidence class**: source-verified. The caller field has no production caller (tests under `tests/unit/entity-readiness/` only), so the override is latent; the unresolved-distance skip is live for non-avian species when a zone exists.
- **Fix**: derive distance from persisted state only (premises geolocation/parcel distance); delete the caller field or use it only when persisted distance is `undefined`, never to widen. Return `CONTROL_ZONE_BLOCK` for every species when an active zone exists and distance is unresolved.
- **Positive regression**: linked premises 2 mi from an HPAI herd → `CONTROL_ZONE_BLOCK` with zone `daysRemaining`; caller distance 30 → still blocked.
- **Negative regression**: herd 30 mi away → sale proceeds; no active zone → unchanged.

## Low

### F2 — Processor acceptance helper trusts caller booleans instead of persisted herd truth

- **Where**: [[src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance]] (`livestock-processing.ts:964-1024`).
- **Caller chain**: processor delivery handler → helper; both call sites (`markets.ts:1722`, `registry-livestock-depth.ts:676`) pass no disease booleans and already ran `livestockSaleGate` (`markets.ts:1505`, `registry-livestock-depth.ts:528`).
- **Persisted before/after**: no state write; the helper reads only its arguments.
- **Ledger/NAV effect**: latent only. A future caller omitting the gate could be accepted with a stale `quarantined:false`, removing head and minting processor cash.
- **Evidence class**: source-verified (latent defense-in-depth drift).
- **Fix**: require the `LivestockSaleGateResult` (or `HerdState`) and derive the booleans internally; reject when the gate result is absent or `allowed=false`.
- **Positive regression**: herd with active withdrawal → refused, no head removed.
- **Negative regression**: clean herd → accepted once.

### F3 — Honey skips the livestock lot-withdrawal block

- **Where**: [[src/farmbench/engine/livestock-sale-gate.ts#livestockLotWithdrawalBlock]] (`livestock-sale-gate.ts:237-238`); hold truth in [[src/farmbench/engine/food-safety.ts#apiarySaleBlocked]] (`food-safety.ts:1008`).
- **Detail**: correct only while every honey outlet consults the apiary gate. Traced outlets do (`registry-livestock-sales.ts:464-468`, `apiary.ts:34`, `registry-apiary-harvest.ts:40`, `community.ts:400`), so this is single-authority fragility, not a current bypass.
- **Evidence class**: source-verified.
- **Fix**: route honey through the lot gate's `lotHoldUntilTick`, or assert at each honey outlet that `apiarySaleBlocked` was consulted.
- **Positive regression**: honey bottled during withdrawal → refused at every outlet.
- **Negative regression**: clean honey → saleable.

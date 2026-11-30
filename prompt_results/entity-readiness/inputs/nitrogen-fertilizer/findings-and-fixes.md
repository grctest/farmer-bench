# Findings and fixes — fertilizer-n (nitrogen) (renewed analysis, 2026-11-30 current-source trace)

Scope: only fertilizer-n (nitrogen). Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 4 finding(s) remain open.

## Open findings

### F-I1 — High — High — [High] product expiry is a caller-supplied label with an override

**Evidence (source-verified).** `isFertilizerProductExpired` (`nutrient-timing.ts` 340-356) computes `expired` from `expiredStock`/`expiryDay` inputs and `blocked = expired && expiredOverride !== true`. `createFertilizerWorkOrder` (`registry-work-orders.ts` 1041-1065) forwards caller `expiredStock`/`expired_stock`/`expired`, `expiryDay`/`expiry_day` and `expiredOverride`/`expired_override` straight through; persisted inventory lots are not consulted on this application path. A caller can assert `expiredOverride:true` and bypass `EXPIRED_PRODUCT`.

**Fix.** Add an engine-owned expiry field to `InventoryLotState` written by `placeInputOrder`/delivery; derive expiry from reserved lots in `createFertilizerWorkOrder`; gate or remove `expiredOverride`.

**Regression.** + an expired lot is refused with `EXPIRED_PRODUCT` naming the lot; − a fresh lot never fires the block and cannot be consumed twice.

### F-I2 — Medium — Medium — [Medium] no hard upper bound on application rate

**Evidence (source-verified).** `createFertilizerWorkOrder` (`registry-work-orders.ts` 942-985) accepts any positive finite `rateLbPerAcre` (or a planned prescription); over-application is priced only through extra inventory consumption and downstream penalties, with no published maximum.

**Fix.** Add a published per-product/per-crop maximum rate to the recommendation table and enforce it with a specific `RATE_ABOVE_MAX` code disclosing the ceiling.

**Regression.** + a rate above the ceiling is refused with the ceiling; − a recommended rate dispatches normally.

### F-I5 — Medium — Medium — [Medium] economic viability not established

**Evidence (source-verified).** Purchase price, application cost and the yield/quality channel are source-verified, but no fixed-seed 365-day season was run and no entity-level margin was computed.

**Fix.** Add a seeded 365-day scenario booking purchase, application and harvest and report the input's marginal contribution.

**Regression.** + margin reconciles to the ledger; − omitting the input yields the documented lower sufficiency/quality.

### F-I4 — Low — Low — [Low] fallback schemas over-advertise ignored arguments

**Evidence (source-verified).** `tools/input-schema-fallbacks.json#tools.order_input` lists many generic properties not consumed for fertilizer orders; caller price keys are ignored by handlers (correct), but the advertised schema is wider than the accepted set.

**Fix.** Publish per-action schemas in `tools/registry/inputs.ts` and mark ignored keys read-only in the fallback table.

**Regression.** + provider schema rejects a caller `priceCents` override; − a valid catalog `product` + integer `quantity` dispatches.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| F-I3 | `nitrogenRetentionFactor` had no tool-level binding | `nitrogenRetentionForApplication` (`fertilizer.ts`) is the state-derived retention authority called by `applyFieldOperationCompletion` (`crop-operations.ts`) | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| F-I1 | High | OPEN — High — [High] product expiry is a caller-supplied label with an override |
| F-I2 | Medium | OPEN — Medium — [Medium] no hard upper bound on application rate |
| F-I4 | Low | OPEN — Low — [Low] fallback schemas over-advertise ignored arguments |
| F-I5 | Medium | OPEN — Medium — [Medium] economic viability not established |
| F-I3 | — | RESOLVED in current source (see above) |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.


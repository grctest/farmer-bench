# Findings and fixes — invariant-violation probe

Severity: **High** = documented guard unreachable from the hub or degradation not recorded; **Medium** = tool-side guards hold but direct state can heal; **Low** = semantic sharpness/cadence documentation. All fixes are proposals only; no source or `lat.md/` file was changed.

## High

### IP-1 — Hub gate omits coverage validity and the work-order operation vocabulary
`src/farmbench/engine/state/invariants.ts#assertWorkOrders:690` checks status, progress, acres and effect-data coupling but never calls `assertCoverageInvariants` (`work-orders.ts:1143`) and never checks `WORK_ORDER_OPERATIONS`. **R:** cloning seed-1 state with `operation:'teleport_crop'`, unknown effect kind and `coverage.doneRuns` `[[0,0],[0,0]]` or `[[0,0],[1,0]]` returned `NO GUARD` from `assertStateInvariants`, while the direct helper threw `RangeError: coverage runs must be valid non-empty rectangles`. **Fix:** call `assertCoverageInvariants` for every order with a coverage seam after `assertWorkOrders`, prefixing the error with the order id; add `WORK_ORDER_OPERATIONS.includes(order.operation)` to the status check. Test both injected forms plus a successful `end_phase` after rejection.

### IP-2 — RLE mask fallbacks are silent in production callers
`work-orders.ts#noteMaskFallback:776` only calls an optional `onNote`; it never calls `src/farmbench/core/fallback-warnings.ts#recordFallbackWarning`. Both production callers (`engine/scheduler/index.ts:387`, `tools/registry/scheduler.ts:553–560`) omit the callback. **Fix:** record a `WORK_ORDER_MASK_FALLBACK` warning in `noteMaskFallback` in addition to `onNote`, and add a >100,000-cell regression asserting one warning in the attempt manifest.

## Medium

### IP-3 — Org-hierarchy invariant heals invalid manager ids before validating
`src/farmbench/engine/delegation.ts#managerFor:73` substitutes the owner for self/unknown/non-supervisor ids; `assertOrgHierarchy:140` then validates the healed chart. The *span operand* was wrong in the earlier audit and is now correct (`:157`), but direct-state injection of bad managers can still be silently repaired. **Fix:** validate raw `workerSeams[*].managerId` (non-empty, bounded, `canSupervise`, `!== workerId`) before building `orgChart`; keep `managerFor` only as a read fallback.

### IP-4 — "Every tick / every snapshot read" is not literal
`src/farmbench/engine/facade.ts#endPhase:305` derives `validate = options.validate ?? (run.validateAlways || phase === 'night')`; `snapshot()` only hashes. `lat.md/simulation.md#Farm state and invariants` and `lat.md/invariants.md` imply all ticks. **Fix:** pass `validate:true` unconditionally from `endPhase`, or expose `validate:'night'|'every'` with the default documented.

## Low

### IP-5 — `assertDomainCapabilities` is presence-derived, not enablement-derived
Now called at `createRun` (`facade.ts:187`, **STALE** earlier "unwired" claim), but `active-domains.ts#domainCapabilityMap` derives `enabled` from the same arrays that supply `present`, so `enabled && !present` is unreachable for well-formed state. **Fix:** derive `enabled` from an explicit persisted marker or remove the helper and rewrite `lat.md/state-model.md#Active domains`.

## What held

Hub rejection of negative/unsafe quantities, duplicate ids, cash/ledger mismatch and invalid statuses; `assertCoverageInvariants` itself; `assertLedgerBalanced` structural checks; livestock/manure/community validators imported by the hub; tool-side org guards (`MANAGER_NOT_FOREMAN`, `SPAN_EXCEEDED`); dispatcher transactional rollback and session usability after rejections; `assertDomainCapabilities` reachability at run creation.

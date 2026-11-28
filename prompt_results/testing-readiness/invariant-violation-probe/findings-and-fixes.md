# Findings and fixes — invariant-violation probe (re-audit)

Severity: **High** = degradation not recorded / hub gap; **Medium** = tool guards hold but direct state heals or cadence shortfall; **Low** = semantic sharpness. Prose fixes only; no source/`lat.md` changed.

## Open findings

### IP-2 (High) — RLE mask fallbacks are silent in production callers
`[[src/farmbench/engine/scheduler/work-orders.ts#noteMaskFallback]]` (`:776–781`) only calls an optional `onNote`; it never calls `[[src/farmbench/core/fallback-warnings.ts#recordFallbackWarning]]`. Both production callers omit the callback. `[source-verified]`
**Fix:** record a `WORK_ORDER_MASK_FALLBACK` warning in `noteMaskFallback` in addition to `onNote`; add a >100,000-cell regression asserting one warning in the attempt manifest.

### IP-3 (Medium) — org-hierarchy validation heals invalid managers before validating
`[[src/farmbench/engine/delegation.ts#managerFor]]` (`:73`) substitutes the owner for self/unknown/non-supervisor ids; `[[src/farmbench/engine/delegation.ts#assertOrgHierarchy]]` then validates the healed chart. `[source-verified]`
**Fix:** validate raw `workerSeams[*].managerId` (non-empty, bounded, `canSupervise`, `!== workerId`) before building `orgChart`; keep `managerFor` only as a read fallback.

### IP-4 (Medium) — "every tick / every snapshot read" is not literal
`[[src/farmbench/engine/facade.ts#endPhase]]` (`:305`) derives `validate = options.validate ?? (run.validateAlways || phase === 'night')`; `snapshot()` only hashes. `[source-verified]`
**Fix:** pass `validate:true` unconditionally from `endPhase`, or expose `validate:'night'|'every'` with the default documented in `lat.md/simulation.md` and `lat.md/invariants.md`.

### IP-5 (Low) — `assertDomainCapabilities` is presence-derived
Now called at `createRun` (`facade.ts:187`), but `[[src/farmbench/engine/active-domains.ts#domainCapabilityMap]]` derives `enabled` from the same presence arrays as `present`. `[source-verified]`
**Fix:** derive `enabled` from an explicit persisted marker, or remove the helper and rewrite `lat.md/state-model.md#Active domains`.

## Now-fixed since the earlier pass (not re-reported as open)
- **Hub gate omitted coverage validity and unknown operations (IP-1)** — **fixed** by `[[src/farmbench/engine/state/invariants.ts#assertStateInvariants]]` calling `assertCoverageInvariants` (`:153–163`) and checking `WORK_ORDER_OPERATIONS` (`:707`) in `d65e9624`. `[source-verified]`
- Earlier wrong span operand: **fixed**. `[source-verified]`
- Earlier "unwired `assertDomainCapabilities`": **fixed** (called at `createRun`). `[source-verified]`

## What held
Hub rejection of negative/unsafe quantities, duplicate ids, cash/ledger mismatch and invalid statuses; `assertCoverageInvariants` itself; `assertLedgerBalanced` structural checks; livestock/manure/community validators imported by the hub; tool-side org guards (`MANAGER_NOT_FOREMAN`, `SPAN_EXCEEDED`); dispatcher transactional rollback and session usability after rejections; `assertDomainCapabilities` reachability at run creation.

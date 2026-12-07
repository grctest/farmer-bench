# Stage 6 - Rate pressure

Do replacement-rate/target calculations drive real decisions, or only advice? Is turnover cost balanced against lost production and empty-stall time?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `get_genetics` exposes the replacement projection |
| Reachable | Pass | read-only, no prerequisites |
| Executed | Pass | `replacementTargetForHerd` is called by two live readers |
| Effective | **Advisory** | no production or cull decision consumes the rate |
| Observable/recoverable | Pass | returned as a projection field |
| Settled/durable | n/a | no state change |
| Repeatable | Pass | pure |

## Trace

- **Tool/schema:** `get_genetics` / `get_herd_status` replacement projection; optional replacement-rate assumptions validated 0..1 (`VALIDATION_ERROR` outside).
- **Registration/availability:** `src/farmbench/tools/livestock/registry-livestock-depth.ts` `getGeneticsStatus`; `src/farmbench/tools/registry/foundation.ts` herd status.
- **Handler:** `replacementTargetForHerd`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** reads herd structure only.
- **Observation/alert:** projection is included in the genetics/status readout.
- **Ledger/NAV:** none.
- **Source symbols:** `src/farmbench/engine/livestock-genetics.ts#replacementRate`, `#replacementTargetForHerd`, `#projectHerdStructure`, `#DEFAULT_REPLACEMENT_RATES` (beef 0.15, dairy 0.3, sheep 0.2, swine 0.4). Live callers: `registry-livestock-depth.ts:937` and `foundation.ts:420`.
- **Evidence class:** source-verified.

## Assessment

Advisory only, as documented. The prior "no live caller" claim is resolved - `replacementTargetForHerd` has two live readers - but neither reader changes production, culling or purchasing. The rate is therefore a planning projection, not an implemented loop. No stage gate is fully met for "drives real decisions"; this is a residual advisory concern (Low).

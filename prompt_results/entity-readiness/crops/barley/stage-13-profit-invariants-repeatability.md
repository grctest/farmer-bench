# Stage 13: Profit, invariants and repeatability

**Crop**: Barley (spring type) (`barley`). **Stage verdict**: Not verifiable. **Persona**: fixed seed `farmbench-crop-audit-barley`, ruleset `standard`, opening `standard`, horizon 365 days (one crop year, year index 0). No live model provider, `bun test`, full check chain, or fixed-seed dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| Ledger, NAV and scoring survive tick/year | src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/tick.ts#runTick; src/farmbench/engine/scoring.ts#scoreFarmRun; src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | confirmed |
| Crop-specific unit arithmetic in catalog | catalog/data/crops/barley.json; src/farmbench/core/units.ts#BUSHEL_WEIGHT_POUNDS; catalog/data/grain-handling.json | source-verified | confirmed |
| Second-season rotation memory | src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor; #rotationPathogenPressure | source-verified | confirmed |
| Fixed-seed 365-day run to terminal state | not re-probed (no dispatcher run authorised) | not-probed | not established |
| Catalog reference 95 bu/ac bu/ac at 450 cents/bu feed bid reference - a stale illustration, not realised revenue | catalog/data/crops/barley.json; src/farmbench/engine/scoring.ts#scoreFarmRun | committed-artifact | dated evidence only |

## Complete trace

- **Exposed**: not established by a fixed-seed dispatcher probe; source-only evidence recorded below.
- **Reachable**: not established by a fixed-seed dispatcher probe; source-only evidence recorded below.
- **Executed**: not established by a fixed-seed dispatcher probe; source-only evidence recorded below.
- **Effective**: not established by a fixed-seed dispatcher probe; source-only evidence recorded below.
- **Observable and recoverable**: not established by a fixed-seed dispatcher probe; source-only evidence recorded below.
- **Settled and durable**: not established by a fixed-seed dispatcher probe; source-only evidence recorded below.
- **Repeatable and economical**: not established by a fixed-seed dispatcher probe; source-only evidence recorded below.

### Tool / action and availability

- Public action surface: `TOOL_REGISTRY` -> `providerVisibleTools`/`exportToolSchemas` -> `availableToolsForState` -> `validateToolArgs`/`normalizeToolArgKeys` -> `invokeTool` (`src/farmbench/tools/registry.ts`).
- Stage-specific observation reaches the agent through `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/engine/observe-views.ts#buildObservationTail`.
- Persisted truth: field/stand via `src/farmbench/engine/state/field-state.ts`, lots via `src/farmbench/engine/state/storage-state.ts`, cash/ledger via `src/farmbench/engine/ledger.ts#postLedgerEntry`, invariants via `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Stage conclusion

This stage is **Not verifiable** for `barley` on source evidence. Where runtime reachability or profitability is asserted, it is explicitly marked **not re-probed**; committed catalog values are dated evidence, not proof of today's dispatcher behaviour.

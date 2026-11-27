# Stage 2: Site and soil - best and worst ground

**Crop**: Canola/rapeseed (spring type) (`canola`). **Stage verdict**: Fully functional. **Persona**: fixed seed `farmbench-crop-audit-canola`, ruleset `standard`, opening `standard`, horizon 365 days (one crop year, year index 0). No live model provider, `bun test`, full check chain, or fixed-seed dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| Soil class, pH and trafficability read before commitment | src/farmbench/engine/agronomy.ts; src/farmbench/engine/soil.ts#phQualityFactor; #isTrafficable; #soilTrafficabilityReason | source-verified | confirmed |
| Rotation pathogen memory and interval | src/farmbench/engine/crop-quality.ts#rotationPathogenPressure; #ROTATION_PATHOGEN_HOST_GROUPS; #ROTATION_INTERVAL_YEARS | source-verified | confirmed |
| Mulch/straw residue credit reaches state | src/farmbench/engine/timing-curves.ts#MULCH_BONUS_CROPS; src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion | source-verified | confirmed |
| Mulch membership: not a MULCH_BONUS_CROPS member; rotation/host memory applies to this crop | src/farmbench/engine/timing-curves.ts#MULCH_BONUS_CROPS; src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS | source-verified | confirmed |

## Complete trace

- **Exposed**: source-verified present for Canola/rapeseed (spring type); runtime not re-probed.
- **Reachable**: source-verified present for Canola/rapeseed (spring type); runtime not re-probed.
- **Executed**: source-verified present for Canola/rapeseed (spring type); runtime not re-probed.
- **Effective**: source-verified present for Canola/rapeseed (spring type); runtime not re-probed.
- **Observable and recoverable**: source-verified present for Canola/rapeseed (spring type); runtime not re-probed.
- **Settled and durable**: source-verified present for Canola/rapeseed (spring type); runtime not re-probed.
- **Repeatable and economical**: source-verified present for Canola/rapeseed (spring type); runtime not re-probed.

### Tool / action and availability

- Public action surface: `TOOL_REGISTRY` -> `providerVisibleTools`/`exportToolSchemas` -> `availableToolsForState` -> `validateToolArgs`/`normalizeToolArgKeys` -> `invokeTool` (`src/farmbench/tools/registry.ts`).
- Stage-specific observation reaches the agent through `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/engine/observe-views.ts#buildObservationTail`.
- Persisted truth: field/stand via `src/farmbench/engine/state/field-state.ts`, lots via `src/farmbench/engine/state/storage-state.ts`, cash/ledger via `src/farmbench/engine/ledger.ts#postLedgerEntry`, invariants via `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Stage conclusion

This stage is **Fully functional** for `canola` on source evidence. Where runtime reachability or profitability is asserted, it is explicitly marked **not re-probed**; committed catalog values are dated evidence, not proof of today's dispatcher behaviour.

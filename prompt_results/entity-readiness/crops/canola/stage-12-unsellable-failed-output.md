# Stage 12: Unsellable and failed output

**Crop**: Canola/rapeseed (spring type) (`canola`). **Stage verdict**: Fully functional. **Persona**: fixed seed `farmbench-crop-audit-canola`, ruleset `standard`, opening `standard`, horizon 365 days (one crop year, year index 0). No live model provider, `bun test`, full check chain, or fixed-seed dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| Severe moisture / sample grade gates | catalog/data/grain-handling.json elevator_severe_moisture_pct; src/farmbench/engine/elevator.ts; src/farmbench/engine/drying.ts#effectiveGradeForLot | source-verified | confirmed |
| Contract fallback and no money mint | src/farmbench/engine/timing-curves.ts#contractSettlementMode; #CONTRACT_FALLBACK_FACTOR; src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents | source-verified | confirmed |
| Invariants prevent double sale | src/farmbench/engine/state/invariants.ts#assertStateInvariants; src/farmbench/engine/facade.ts#runTick | source-verified | confirmed |
| Rejected lot rollback | src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion | source-verified | confirmed |
| Severe gate 13%; fallback not a CONTRACT_GATED_CROPS member | src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR; src/farmbench/engine/drying.ts#effectiveGradeForLot | source-verified | confirmed |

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

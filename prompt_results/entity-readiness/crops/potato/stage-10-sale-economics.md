# Stage 10: Sale economics by quality grade

**Crop**: Potatoes (`potato`). **Stage verdict**: Partially functional. **Persona**: fixed seed `farmbench-crop-audit-potato`, ruleset `standard`, opening `standard`, horizon 365 days (one crop year, year index 0). No live model provider, `bun test`, full check chain, or fixed-seed dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| Single settlement authority and grade haircuts | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents; #GRADE_DISCOUNTS; src/farmbench/engine/elevator.ts#buildSettlementTicket | source-verified | confirmed |
| Every outlet uses the same authority | src/farmbench/tools/registry/markets-tool-sell-spot.ts; #market-channels.ts; #markets-specialty.ts; #logistics.ts (settledLotPriceCents callers) | source-verified | confirmed |
| Contract fallback factor | src/farmbench/engine/timing-curves.ts#contractSettlementMode; #CONTRACT_FALLBACK_FACTOR | source-verified | confirmed |
| Caller cannot supply price | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents (market quote ceiling; caller label ignored) | source-verified | confirmed |
| Spot reference 1,200 cents/cwt contract estimate; CONTRACT_GATED_CROPS -> 0.8 fallback, NOT a hard sale gate | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents; src/farmbench/engine/timing-curves.ts#contractSettlementMode | source-verified | confirmed |

## Complete trace

- **Exposed**: implemented with the qualification recorded in the stage verdict above; runtime not re-probed.
- **Reachable**: implemented with the qualification recorded in the stage verdict above; runtime not re-probed.
- **Executed**: implemented with the qualification recorded in the stage verdict above; runtime not re-probed.
- **Effective**: implemented with the qualification recorded in the stage verdict above; runtime not re-probed.
- **Observable and recoverable**: implemented with the qualification recorded in the stage verdict above; runtime not re-probed.
- **Settled and durable**: implemented with the qualification recorded in the stage verdict above; runtime not re-probed.
- **Repeatable and economical**: implemented with the qualification recorded in the stage verdict above; runtime not re-probed.

### Tool / action and availability

- Public action surface: `TOOL_REGISTRY` -> `providerVisibleTools`/`exportToolSchemas` -> `availableToolsForState` -> `validateToolArgs`/`normalizeToolArgKeys` -> `invokeTool` (`src/farmbench/tools/registry.ts`).
- Stage-specific observation reaches the agent through `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/engine/observe-views.ts#buildObservationTail`.
- Persisted truth: field/stand via `src/farmbench/engine/state/field-state.ts`, lots via `src/farmbench/engine/state/storage-state.ts`, cash/ledger via `src/farmbench/engine/ledger.ts#postLedgerEntry`, invariants via `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Stage conclusion

This stage is **Partially functional** for `potato` on source evidence. Where runtime reachability or profitability is asserted, it is explicitly marked **not re-probed**; committed catalog values are dated evidence, not proof of today's dispatcher behaviour.

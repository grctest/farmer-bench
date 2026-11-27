# Stage 7: Growth and monitoring

**Crop**: Sorghum (millet) (`sorghum`). **Stage verdict**: Fully functional. **Persona**: fixed seed `farmbench-crop-audit-sorghum`, ruleset `standard`, opening `standard`, horizon 365 days (one crop year, year index 0). No live model provider, `bun test`, full check chain, or fixed-seed dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| Stand creation and GDD advance | src/farmbench/engine/phenology.ts#createCropStand; #gddForDay; #stageForGdd; #advanceStandDayWithClimate; #effectiveGddForDay | source-verified | confirmed |
| Daily quality is stage-gated | src/farmbench/engine/phenology.ts#dailyQualityProduct; src/farmbench/engine/yield.ts#dailyQualityProduct | source-verified | confirmed |
| Observation publishes population/stage/stress/next tool | src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/observe-views.ts#buildObservationTail | source-verified | confirmed |
| Stand target: 70,000 seeds/ac; 10 / 38 C, 1,300 C-days, no vernalization | src/farmbench/engine/phenology.ts#createCropStand; #stageForGdd | source-verified | confirmed |

## Complete trace

- **Exposed**: source-verified present for Sorghum (millet); runtime not re-probed.
- **Reachable**: source-verified present for Sorghum (millet); runtime not re-probed.
- **Executed**: source-verified present for Sorghum (millet); runtime not re-probed.
- **Effective**: source-verified present for Sorghum (millet); runtime not re-probed.
- **Observable and recoverable**: source-verified present for Sorghum (millet); runtime not re-probed.
- **Settled and durable**: source-verified present for Sorghum (millet); runtime not re-probed.
- **Repeatable and economical**: source-verified present for Sorghum (millet); runtime not re-probed.

### Tool / action and availability

- Public action surface: `TOOL_REGISTRY` -> `providerVisibleTools`/`exportToolSchemas` -> `availableToolsForState` -> `validateToolArgs`/`normalizeToolArgKeys` -> `invokeTool` (`src/farmbench/tools/registry.ts`).
- Stage-specific observation reaches the agent through `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/engine/observe-views.ts#buildObservationTail`.
- Persisted truth: field/stand via `src/farmbench/engine/state/field-state.ts`, lots via `src/farmbench/engine/state/storage-state.ts`, cash/ledger via `src/farmbench/engine/ledger.ts#postLedgerEntry`, invariants via `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Stage conclusion

This stage is **Fully functional** for `sorghum` on source evidence. Where runtime reachability or profitability is asserted, it is explicitly marked **not re-probed**; committed catalog values are dated evidence, not proof of today's dispatcher behaviour.

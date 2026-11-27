# Stage 4: Weather and climate - good and bad

**Crop**: Sunflowers (`sunflower`). **Stage verdict**: Partially functional. **Persona**: fixed seed `farmbench-crop-audit-sunflower`, ruleset `standard`, opening `standard`, horizon 365 days (one crop year, year index 0). No live model provider, `bun test`, full check chain, or fixed-seed dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| GDD is Celsius; F-days scale x1.8 only | src/farmbench/core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY; #fahrenheitDaysToCelsiusDays | source-verified | confirmed |
| Flowering forecast published | src/farmbench/engine/phenology.ts#predictedFloweringDayFor; src/farmbench/engine/observe.ts#buildObservation | source-verified | confirmed |
| Drought / heat / crusting / frost paths | src/farmbench/engine/yield.ts#WATER_STRESS_KY; src/farmbench/engine/agronomy.ts#etWaterQualityFactor; src/farmbench/engine/timing-curves.ts#CRUSTING_EMERGENCE; #frostKillFactor; #floweringHeatYieldFactor | source-verified | confirmed |
| Runtime weather sequence for this seed | not re-probed (no fixed-seed dispatcher run authorised) | not-probed | not established |
| Ky path: NO WATER_STRESS_KY entry and waterStressCropIdFor returns undefined - etWaterQualityFactor keeps legacyWaterQuality (no Ky overlay); soil gate: legacy sunflower 8 C; no calibrated group | src/farmbench/engine/yield.ts#WATER_STRESS_KY; src/farmbench/engine/yield.ts#waterStressCropIdFor; src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES | source-verified | confirmed |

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

This stage is **Partially functional** for `sunflower` on source evidence. Where runtime reachability or profitability is asserted, it is explicitly marked **not re-probed**; committed catalog values are dated evidence, not proof of today's dispatcher behaviour.

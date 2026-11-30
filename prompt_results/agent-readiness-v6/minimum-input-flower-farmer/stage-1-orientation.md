# Stage 1 — Orientation (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

The agent can read the input market, stand/quality state, no-input options, and the next enabling tool before buying anything.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| input market visible | `get_input_market` in `tools/registry/inputs.ts#inputsToolEntries`; `engine/input-market.ts#placeInputOrder` reads | source-verified | supported |
| field stand/quality visible | `get_field_status`, `observabilityToolEntries` (`tools/registry/observability.ts`) | source-verified | supported |
| flower margin/cull/enabling tools visible | `engine/flower-enterprise.ts#flowerEnterpriseObservation` (`lat.md/flowers.md:47`) | source-verified | supported |
| consolidated observation | `engine/observe.ts#buildObservation`, `get_observation` | source-verified | supported |
| profit levers incl. no-input | `get_profit_levers` (observability) | source-verified | supported |

**Trace:** registry entries → `TOOL_REGISTRY`, provider-visible via `providerVisibleTools`, schemas via `exportToolSchemas`; availability via `availableToolsForState`; dispatch via `runner/dispatcher.ts#invokeTool` with `validateToolArgs` and `normalizeToolArgKeys`. All four reads are phase-`*`/read-only and require no purchase, so orientation is reachable at tick 0 of `buildStartingState`. Idempotency is read-only. Observation/alert is the readout itself; no ledger/NAV mutation.

**Verdict: supported (no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `applyFlowerHarvestCompletion`, `NO_COOLER_TEMPERATURE_C`, `advanceFlowerQuality`, `flower_cull`, `buyerStandingBlock`. Historical stage analysis above is retained.

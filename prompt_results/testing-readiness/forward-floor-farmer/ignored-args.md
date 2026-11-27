# Ignored args — forward-floor farmer

## Verdict

**Partially guarded.** Out-of-band terms are echoed in the engine result's `data.ignoredArgs` and reach the agent through the tool handler, but `src/farmbench/runner/dispatcher.ts#invokeTool` has no special handling for them — the prompt's attribution is drifted.

## Design intent (lat.md)

- `lat.md/tool-domains.md#Argument normalization` (`:53-59`) says arguments are normalized at the invoke boundary (`TOOL_ARG_ALIASES`, `normalizeToolArgKeys`) and `invokeToolCore` applies it before `tool.invoke`.
- `lat.md/marketing-channels.md#Forward contracts and collections` (`:31-33`) says `signForwardContract` "clamps caller floors and basis spreads … and reports ignored arguments".
- The prompt §3.2 expects out-of-band values to "appear in `ignoredArgs` with the engine-derived term applied".

## Source verification (source-verified)

- `src/farmbench/engine/marketing-contracts.ts:535` — `const ignoredArgs: string[] = []`; `:551` (invalid floor rejection data), `:564-566` (clamped floor → pushes `'floorPriceCentsPerUnit'`, `'floor'`), `:571-573` (clamped basis → pushes `'basisCentsPerUnit'`, `'basis'`); `:682` attaches `ignoredArgs` to the success `data` only when non-empty.
- `src/farmbench/tools/registry/markets.ts:454-488` — the `sign_forward_contract` handler returns `signForwardContract(...)` unchanged, so `data.ignoredArgs` is present in the tool envelope.
- `src/farmbench/runner/dispatcher.ts:832-852` (`invokeTool`) handles idempotency, round limits and phase closure; repository-wide search finds **no** `ignoredArgs` token anywhere in `dispatcher.ts`. There is no dispatcher-level aggregation, deduplication or telemetry for ignored arguments — they are simply per-handler `data`.
- `src/farmbench/runner/dispatcher.ts#invokeToolCore:915` applies `normalizeToolArgKeys` before the handler, which is a different concern from reporting ignored values.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** signing a `min_price` contract with a 10× floor yields `data.ignoredArgs = ['floorPriceCentsPerUnit','floor']` and a floor at `offer + 10%`; a basis of 999 yields `['basisCentsPerUnit','basis']` and ±50c/bu. Values within band produce no `ignoredArgs` array.
- **Rejection codes:** none triggered by the clamp itself; `VALIDATION_ERROR` only for a malformed floor/basis before clamping.
- **Score effect:** none — `ignoredArgs` is transparent reporting, not a state or scoring change.

## Gap

Documentation/symbol drift: the prompt cites `dispatcher.ts#invokeTool` as the recorder of `ignoredArgs`; in reality the engine handler builds the list and the dispatcher passes it through. Severity Low/Design, not a functional bypass.

## Fix direction (prose only)

1. Correct the prompt/`lat.md` citation to name `marketing-contracts.ts#signForwardContract` as the authority for `ignoredArgs`.
2. If dispatcher-level visibility is desired, aggregate `data.ignoredArgs` into the tool envelope metadata (or `sessionOperatorTelemetry`) without altering the handler result, so forgery attempts are observable across calls.

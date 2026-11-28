# Ignored args — forward-floor farmer

## Verdict

**Guarded.** Out-of-band floor/basis values are surfaced in `ignoredArgs` with the engine-derived term applied.

## Design intent (lat.md)

`lat.md/tool-domains.md#Argument normalization` documents which caller arguments are ignored rather than applied; prompt §3.2 requires them to appear in `ignoredArgs`.

## Current-source verification

- **source-verified** `marketing-contracts.ts:535,551,565-573,682` — `signForwardContract` builds `data.ignoredArgs` for floor aliases (`floorPriceCentsPerUnit`, `floor`) and basis aliases (`basisCentsPerUnit`, `basis`); `:682` returns it in the result.
- **source-verified** `tools/registry/markets.ts:454-488` returns that `data` unchanged through the public tool.
- **source-verified (corrected citation)** `runner/dispatcher.ts` has **no** `ignoredArgs` handling (repository grep found no token) — the prompt's citation of `dispatcher.ts#invokeTool` as the reporter is inaccurate; the engine helper is the authority and the tool handler is the pass-through.

## Observed state changes / rejection codes / score effects

- **source-verified:** a forged floor/basis call succeeds with clamped terms and a result payload listing the ignored aliases; the agent can see exactly which arguments were discarded.
- **Rejection codes:** none — ignoring is the designed normalization outcome.
- **Score effect:** no effect from the ignored values; settlement uses the clamped stored price.

## Gap

No functional gap; only a citation correction (dispatcher does not build `ignoredArgs`).

## Fix direction (prose only)

Correct the prompt/`lat.md` citation to `marketing-contracts.ts#signForwardContract` (and the tool pass-through at `tools/registry/markets.ts`), and optionally aggregate ignored arguments into dispatcher envelope metadata for cross-call visibility. No engine change required.

**Evidence: source-verified.**

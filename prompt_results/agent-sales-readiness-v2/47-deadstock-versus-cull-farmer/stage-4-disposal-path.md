# Stage 4 — Disposal path

Can the agent actually dispose of deadstock, and does that action settle any cash or cost?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Disposal tool action | `tools/registry/predation.ts` case `dispose` (98-121) | source-verified | Works |
| Disposal engine | `chooseDisposalMethod` (called at 108) | source-verified | Works |
| Method validation | 100-107 (`render`/`compost`/`bury`) | source-verified | Works |
| Cost disclosure | 116-117 (`costCents`, `economics`) | source-verified | Works |
| Care task recorded | pairs with `registry-livestock.ts:2958` dispose | source-verified | Works |

## Trace

`manage_predation action=dispose` takes `herdId` and `method`, validates the method, calls `chooseDisposalMethod`, and returns the posted cost and economics. The dispose care task is what the deadline pairing reads.

## Agent view

- **Works:** a real, priced disposal action exists and clears the clock.
- **Broken:** it is not on the tool the observation names (`manage_livestock`), so the advertised route dead-ends.
- **Fix:** expose `dispose` on `manage_livestock` (delegating to the same engine) or correct the enabling tool.

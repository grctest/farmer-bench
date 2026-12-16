# Stage 3 — Provider view

Question: does `providerVisibleTools` hide only gated placeholders, not usable info tools?

## What works

- `src/farmbench/tools/registry.ts#providerVisibleTools` is `[...TOOL_REGISTRY, ...ALIAS_TOOL_ENTRIES].filter(isAgentAdmitted)`, with `isAgentAdmitted = placeholder !== true && agentSafe !== false` (source-verified, lines 905–919). It hides no usable info tool: none of the info tools is a placeholder.
- It is not phase- or state-aware by design; its consumers are capability/evidence checks (`src/farmbench/validity/capabilities.ts` lines 245 and 307, `validity/evidence.ts` line 488, `validity/production-verifiers.ts` line 97).
- The live enabling-tool name set is installed from it at module load (`installRegisteredToolNames(providerVisibleTools())`) and asserted non-empty.

## What is broken or missing

- Nothing at this stage. Note that because it is not state-aware, it cannot be used to prove "everything declared is callable" - the session-level `availableTools` is the right authority.

## Evidence

- Source-verified: `registry.ts` lines 900–930.

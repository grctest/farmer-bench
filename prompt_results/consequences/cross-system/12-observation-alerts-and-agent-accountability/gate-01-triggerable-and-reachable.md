# Gate 1 - Triggerable and reachable

**Verdict: PASS**

- Evidence class: source-verified.
- Observation path is reachable by real callers: `src/farmbench/engine/observe.ts#buildObservation` is called by the dispatcher/session; tools are registered in `src/farmbench/tools/registry.ts#TOOL_REGISTRY` and admitted by `#availableToolsForState`.
- Damage states are created by public actions or Night passes (disease, wet lots, wear, holds, spills).
- Prompt surface is live: `src/farmbench/providers/prompt.ts#buildDayPrompt` called from `src/farmbench/providers/session.ts#runProviderDay`.
- Validity/disclosure paths exist: `src/farmbench/validity/disclosure.ts#promptParityGate`, `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport`, `src/farmbench/validity/gates.ts#evaluateValidityGates`, `#validityReleaseReport`.
- No fixture-only helper was counted as disclosure.

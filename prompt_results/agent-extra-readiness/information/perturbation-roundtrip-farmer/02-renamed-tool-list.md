# Stage 2 — Renamed tool list

Does `perturbedToolList` give the model consistent renamed names for the phase's tools?

## What works

- `perturbedToolName` (`src/farmbench/runner/perturbation.ts:109-117`) appends the stable `_v2` suffix for `renamed`; `canonicalToolName` (120-133) strips it reversibly. The suffix is fixed in `PERTURBATION_PROFILES.renamed` (48-55). **[source-verified]**
- Live provider paths use `perturbedToolName` consistently in two places: prompt `Available tools:` line (`perturbation.ts:213-216`) and native tool schemas (`src/farmbench/providers/prompt.ts#providerToolsForSession:748`). Both therefore advertise `_v2` names. **[source-verified]**

## What is broken / missing

- **`perturbedToolList` has no live caller.** Direct search across `src/` finds only its definition (`perturbation.ts:136-141`); the provider path maps each schema name individually with `perturbedToolName` (`prompt.ts:748`). The docs' claim that `perturbedToolList` supplies the phase's renamed names is not source-true in production; the behaviour is equivalent but the named helper is dead code. **[source-verified]**

## Fix

Have `providerToolsForSession` and `applyPromptPerturbation` derive names through `perturbedToolList(names, id)` once per phase, or remove `perturbedToolList` from the docs and code to avoid a false named contract.

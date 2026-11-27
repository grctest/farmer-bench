# Stage 3 — Full fidelity

**Claim under test:** confirm the full view matches the raw `buildObservation` output exactly.

**Source-verified.** `src/farmbench/runner/observability.ts#applyObservability` line 190: `if (level === 'full') return observation;` — identity return, no metadata, no copy. `src/farmbench/runner/observability.ts#applyAgentObservability` line 347 does the same for read data. `lat.md/providers.md#Providers#Fidelity and perturbation` line 39: "`full` returns the input untouched".

**Runtime-probed.** `--seed 1`: `buildObservation(state, {seed:'1'})` was used directly as the full view; no `observability` metadata key was added by `applyObservability(obs, {level:'full'})`, and the object was returned unchanged (source-verified identity). A strict deep-equality probe against a second build was not performed, but the identity return is unambiguous.

**Verdict:** PASS — source-verified identity return.

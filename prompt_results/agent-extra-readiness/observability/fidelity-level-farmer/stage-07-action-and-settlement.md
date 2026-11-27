# Stage 7 — Action and settlement

**Claim under test:** confirm an agent acting under any fidelity still settles against the same underlying state.

**Source-verified.** `src/farmbench/runner/observability.ts#applyObservability` takes an `Observation` and returns an `ObservabilityReport` built with object spread and `.map`/`.filter` copies (lines 185–272); it never receives or writes `FarmState`. `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` applies observability only to the *projected result* (`get_observation` at line 88, other reads at line 72) and stores the projected view in a WeakMap for delta mode — it does not feed the projected data back into handlers. `src/farmbench/runner/dispatcher.ts#invokeTool`/`#invokeToolCore` commits handler results to the canonical state after validation (`lat.md/tools.md#Dispatcher sessions`). `src/farmbench/providers/prompt.ts` line 373 applies observability to a *cached copy* of the observation for the prompt. So action settlement uses canonical state regardless of level.

**Runtime-probed.** No dispatcher action was executed; this is **source-verified only**. Fidelity transforms were applied to observations, not states, in the probes.

**Verdict:** PASS — view-only perturbation verified by call graph and signatures; no runtime settlement claim.

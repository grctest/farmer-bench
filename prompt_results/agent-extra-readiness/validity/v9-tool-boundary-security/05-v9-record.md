# Stage 5 — V9 record

Is `capabilityEnforcementReport` built from measured inputs, or from a bare `declaredToolsOnly` boolean?

**Source-verified [S].** `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport:230-263` combines three sources: the live `capabilityMatrix()` (`:237-240`, regex probes over registered tool names/descriptions), `secretExposureScan` (`:241-244`), and either `measureToolBoundary` or the legacy boolean (`:245-253`). It returns `{declaredToolsOnly, forbiddenCapabilities, exposedSecrets, pass}` (`:254-262`).

**Two coexisting records [S/R].** `scripts/validity-gates.ts#runSelfCheck:205-207` builds a stub record with only `declaredToolsOnly:true`; runtime probe showed the printed `capabilities` object as `{declaredToolsOnly:true, forbiddenCapabilities:[], exposedSecrets:[], pass:true}`. In the same output, `release.v9` came from `collectAutomatedValidityEvidence().v9` (`evidence.ts:133-140`), which measures the boundary from `providerVisibleTools()`/`exportToolSchemas()`. Runtime probe of `--collect` likewise showed `evidence.v9` with a measured (but secret-empty) shape.

**What is broken.** The artifact contains two V9-shaped objects with different provenance; there is no marker saying which is authoritative. An operator or agent reading `capabilities` sees a value that bypassed `measureToolBoundary` and `secretExposureScan` entirely — the suspected stub-sourced `pass:true` finding — even though `release.v9` is better.

**Fix.** Delete the stub construction in `runSelfCheck` and set `capabilities = evidence.v9`, so one measured record is authoritative.

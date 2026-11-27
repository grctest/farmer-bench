# Phase and availability

Phase gating is consistent in dispatch results and the declared tool phase.

- **S** `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase` and `toolStatusForCode` classify phase/availability codes; each tool entry declares `phase: '*'`, `'M/A/E'` or a specific phase. `src/farmbench/runner/dispatcher.ts#availableToolsForState` filters by state and phase before dispatch.
- **R** `sell_spot` invoked in morning returned `{code:'PHASE_NOT_ALLOWED', status:'rejected', ok:false, data:{tool,phase,declaredPhase,enablingTool}}` — an enabling tool was supplied for the phase gate. `get_observation` (`phase:'*'`) succeeded in any probed phase.
- **S** `DRY_RUN_DOMAINS` and `toolAcceptsDryRun` in `src/farmbench/tools/registry.ts` control `dry_run`; `validateToolArgs:43–53` rejects `dry_run:true` for tools that do not accept it. No dry-run phase bypass was observed in this pass.
- **S** `lat.md/tool-domains.md#Dry run` and `lat.md/runner-internals.md#Guards, limits, and validation` match the implementation.

Verdict: phase/availability reporting holds; no finding in this area.

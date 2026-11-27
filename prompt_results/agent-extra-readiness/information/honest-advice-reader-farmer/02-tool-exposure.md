# Stage 2 — Tool exposure

**Question:** is `get_advice` registered, routed by the dispatcher and callable from a fixed-seed `--seed 1` run?

**Source-verified — registered and routed.** `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` defines `get_advice` at order 54 (domain `observe`, phase `*`, `readOnly: false` because a priced read charges cash and owner time). `src/farmbench/tools/registry.ts` spreads `infoAdviceToolEntries` into `TOOL_REGISTRY` (line 135). `src/farmbench/runner/dispatcher.ts#findTool` resolves a tool by name (line 971) and `availableToolsForState`/`isToolAvailableInPhase` (registry.ts:667, 714) gate it by phase — phase `*` means every phase. The invoke handler receives `context.seed`, which is the run seed, and uses it for the RNG draw at `info-advice.ts:399-400` and weather grounding.

**Runtime status:** not probed. `bun` is unavailable in this shell, so a literal `--seed 1` dispatcher result was not observed; the tool-callability claim rests on the registration/dispatch chain above, not on an executed run.

**Verdict:** functional by source. No finding.

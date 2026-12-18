# Stage 2 — Tool exposure

**Question:** is `get_advice` registered, routed by the dispatcher and callable from a fixed-seed `--seed 1` run?

## What works

- `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` registers exactly one tool, `get_advice`: `order: 54`, `domain: 'observe'`, `action: 'get_advice'`, `phase: '*'`, `readOnly: false`, with an explicit closed `inputSchema` (`info-advice.ts:235–271`). The alias keys in the schema (`adviceReadId`, `read_id`, `signalRef`) are echoed by `input-schema-fallbacks.ts:189` (`get_advice: ['adviceReadId','read_id','signalRef']`) and the generated JSON table, so both spelling families reach the handler.
- Assembly and routing are live: `src/farmbench/tools/registry.ts#orderedTools` spreads `infoAdviceToolEntries` at `registry.ts:144`; `INFORMATION_DOMAIN_TOOL_NAMES` includes `get_advice` at `registry.ts:221–223`; `src/farmbench/runner/dispatcher.ts#invokeToolCore` resolves tools via `findTool(name)` (`dispatcher.ts:1146`) and calls `tool.invoke(...)` at `dispatcher.ts:1556`.
- The raw run seed is supplied to the handler as `ToolContext.seed = session.run.seed` (`dispatcher.ts:1537–1556`, seed line 1543), which is what `info-advice.ts:511–512` reads to address the `advice` RNG stream. No live provider is required: the handler is deterministic state → state.
- `readOnly: false` is deliberate (a paid read charges cash and owner hours). The zero-cost guard is `visitCostCents > 0 && cashCents < visitCostCents` (`info-advice.ts:488–498`), so a free/waived read is not blocked by negative cash, matching `lat.md/information-programs.md#Advice and rumours`.

## What is broken or missing

- Tool exposure itself is complete; no registration, schema or routing defect. The only prior issue on this seam was the seed-bearing read id (F1), now resolved (see Stage 1).
- The reachable handler contains the F2 noise-draw defect (Stage 5), so *callable* does not mean *safe*.

## Evidence / live-caller chain

- `dispatcher.ts#invokeTool` → `invokeToolInternal` → `invokeToolCore` → `findTool` → `get_advice.invoke` → `adviceObservation`. `phase: '*'` plus the per-phase round budget (`dispatcher.ts:1091–1106`) means multiple topic reads can be issued in one phase, which is the precondition for F2.
- No fixed-seed dispatcher probe was run; runtime behavior was not re-probed.

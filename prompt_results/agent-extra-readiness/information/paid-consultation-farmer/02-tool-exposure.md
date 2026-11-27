# Stage 2 — Tool exposure

**Question:** is the consultation request registered, routed and callable from a fixed-seed `--seed 1` run?

**Source-verified — yes.** `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` registers `manage_consultation` (order ~90, domain `observe`/`operations`) with a closed `action` enum including `request`, plus `consult_union_rep` (line 311) for the labour-topic consult. `registry.ts:141` spreads the entries into `TOOL_REGISTRY`; `runner/dispatcher.ts#findTool` routes by name. The `request` handler calls `requestConsultation` with state-derived specialistId, topic and brief; `src/farmbench/engine/commands.ts` also calls it for command-driven requests, and `registry/letters.ts#letterDispatcher` maps `consult_union_rep` to the same engine function.

**Runtime status:** not probed (`bun` unavailable).

**Verdict:** functional. No finding.

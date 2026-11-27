# Stage 6 — Action

**Claim under test:** can the named tool actually resolve the due chore and settle it in state?

**Source-verified.** Real care actions exist: `src/farmbench/tools/registry/animal-care.ts` exposes care tasks and `src/farmbench/engine/care.ts#careTaskClaimedThisTick` (lines 350–359) prevents a duplicate claim paying twice in one phase; `CARE_TASK_SPECS` and `MAX_CARE_TASK_RECORDS` bound the ledger (`lat.md/community-welfare.md#Animal care` lines 55–57). `careTaskRecord` appends to `herd.care.recentTasks` (care.ts line 422). So state mutation machinery is live.

The break is at the *handoff*: because `HerdCareObservation.due` only says `feed` / `water` / `feed_reserve_empty` / `water_reserve_empty`, no tool name is advertised, and the dispatcher cannot be driven from readiness alone. `src/farmbench/tools/registry/animal-care.ts#care:` calls `careStatus` (line 740) for its readout but that readout is a tool result, not the `get_observation` readiness slice. The agent must already know which tool to call from elsewhere (prompt cheat-sheet in `src/farmbench/providers/prompt.ts`, or `get_profit_levers`), which is exactly the "advisory-only" failure mode the lens tests.

**Runtime-probed.** No dispatcher `invokeTool` action round was executed (bun unavailable; not claimed). Mutation settlement is therefore **source-verified only**.

**Verdict:** action machinery exists, but readiness does not trigger it — dead-end from the agent's point of view. Finding F1.

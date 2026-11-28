# Stage 1 — Orientation

The agent can distinguish deadstock from live culls in `buildObservation`, but the disposal hint points at a tool that does not perform disposal.

**Works `[SV]`.** `buildSalesObservationSlices` (`engine/observe-views.ts:885-916`) scans herd `movements` for `kind:'death'`, pairs them with `care.recentTasks` entries `task:'dispose'`, derives severity via `deadStockConditionSeverity`, and publishes `herdId`, `deathDay`, `deadlineHours`, `disposed`, `daysSinceDeath` and an enabling tool. Cull candidates are a separate slice (`:850-882`). The two are never conflated by a value helper.

**Broken `[SV]`.** The disposal slice sets `enablingTool:'manage_livestock'` (`:911`), but the live disposal action is `husbandry_task` with `task:'dispose'` (`tools/registry/animal-care.ts:301,584`). Seed-1 opening state has no deaths, so the slice is absent `[RP]`; after a mortality event the agent would be sent to the wrong tool.

**Fix.** Change the hint to `husbandry_task task:dispose` and add `method` guidance (`renderer`/`compost`).

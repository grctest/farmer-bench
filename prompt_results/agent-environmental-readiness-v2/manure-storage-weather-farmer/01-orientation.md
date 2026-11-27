# Stage 1 — Orientation

**Question:** does status expose design capacity, freeboard, fill fraction, MMP cadence and turn-due state?

**Source-verified — yes, through one registered tool.** `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` registers `manage_manure` (order 19.1, domain `field_work`, phase `M/A/E`); it is included in `TOOL_REGISTRY` by `src/farmbench/tools/registry.ts` and dispatched by name via `runner/dispatcher.ts#findTool`. The `status` action (`registry/manure-storage.ts:70-103`) publishes `capacityKg`, `levelKg`, `daysToFull`, windrow `turnCount`/`temperatureC`/`cured`, haul count and `alerts`.

`src/farmbench/engine/manure-storage.ts#manureAlerts` (lines 919-1000) supplies the remaining fields: fill fraction ≥ 0.8 or `daysToFull <= 7` triggers `manure:full`; insufficient freeboard against `MANURE_PROVISIONAL_FREEBOARD_PCT = 0.1` triggers `manure:unsafe_freeboard`; `mmpCadenceView` triggers `manure:mmp_overdue` with the published penalty and `enablingTool: 'file_report'`; windrows needing a turn emit `manure:turn_due` with `action:turn` in the message and `enablingTool: 'manage_manure'`; cured windrows emit `manure:cured`. All alerts name a callable tool.

**Nuance:** status publishes two differently labelled generation numbers — `dailyGenerationKg` (`calibrated_per_head`) and `nightFillKg` (`herd_pool_delta`) — precisely because the Night sweep uses the latter (stage 2). An agent reading only `dailyGenerationKg` would mis-predict fill.

**Verdict:** functional and agent-usable. **Fix:** include the numeric fill fraction and `freeboardPct` directly in the status payload (currently only encoded in alert ids/messages) so an agent can rank facilities without parsing prose.

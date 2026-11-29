# Stage 10 — Sale economics by grade — Fully functional

**Verdict: Fully functional.** All claims below are labelled **source-verified** from direct reads of the current working tree; `runtime-probed: NOT RUN` where a dispatcher path would be needed. Design-map context came from the permitted `lat.md/` implementation docs (committed-artifact), never from `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Canonical grade haircuts | engine/grade-discounts.ts#GRADE_DISCOUNTS | source-verified | Effective | `malting: 0`, `feed: 0.12`. |
| Settled price authority | engine/market-sale-paths.ts#settledLotPriceCents:205 | source-verified | Effective | Caller price ignored; grade haircut and lot value both read persisted truth. |
| Every outlet shares settlement | engine/elevator.ts#buildSettlementTicket; tools/registry/markets.ts; market-channels.ts; markets-specialty.ts | source-verified | Effective | Source-verified call sites; runtime-probed NOT RUN. |
| Contract fallback 0.8 without mint | timing-curves.ts#contractSettlementMode,#CONTRACT_FALLBACK_FACTOR | source-verified | Settled | Fallback, not a hard gate. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (src/farmbench/tools/registry.ts:715) filters by phase, active domain and farm state; tool args are normalized and validated before any handler runs — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → tool handler → engine mutation → scheduler (`createSchedulerSystem`, src/farmbench/engine/scheduler/index.ts) → Night (`runTick`, src/farmbench/engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — A `feed` or wet lot earns less than a `malting` lot from the same quote — source-derived; runtime-probed NOT RUN.
- **observable** — `buildObservation` (src/farmbench/engine/observe.ts:2702), `get_field_status` (src/farmbench/tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — Cash, receivables and inventory post once through `postLedgerEntry` — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); a second-season or terminal-state claim is `runtime-probed: NOT RUN` and is not asserted. Source paths for replay guards are listed per stage.

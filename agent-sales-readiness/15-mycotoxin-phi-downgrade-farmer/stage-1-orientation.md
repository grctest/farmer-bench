# Stage 1 — Orientation

Before selling, the agent needs to see completed sprays and their PHIs, which lots are wet-held, residue/withdrawal status, the graded lot outcomes, and the enabling tool for a sale. `buildObservation` does expose work orders, ledger postings, notices and buyer reputation, and there is a public `get_profit_levers`/opportunity list, but none of the persona's three signals (spray interval, wet-held lot, residue status) appears as a first-class observation, and the primary `sell_spot` grade path has no enabling opportunity. The agent is partly oriented but cannot perceive the exact penalties it is meant to avoid.

## What works

- `buildObservation` (`src/farmbench/engine/observe.ts:667`) publishes the current day/phase/tick, `cashCents`, `navCents` (`:1243-1245`), `fields` with soil moisture/temperature/stage (`:672-707`), `pendingInputs` (`:764-782`), `workOrderIds` and proposed/queued/paused work-order alerts with explicit `activate_work_order` guidance (`:900-919`), `notices` with `enablingTool` derived from notice code (`:1006-1021`), day `postings` (`:1040-1057`), and a buyer `reputation` band list (`:1138-1147,1263`). [[lat.md/tool-catalog#Observation and memory]]
- `get_observation`, `get_field_status`/`get_fields`, `get_weather_forecast` and `get_climate` are registered read tools; [[lat.md/tool-catalog#Observation and memory]] and [[lat.md/tools#Observations]] document the assembly. [[lat.md/agent-readiness#Strictly crops-only farmer]] records the same observation surface as live under `--seed 1`.
- The opportunity surface is a real, filtered catalog: `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts:526-540`) gates ~40 `PROFIT_OPPORTUNITIES` by state and publishes up to 8 with `tool` + `requires` (`src/farmbench/engine/observe.ts:45,1120,1215-1222`), including `direct_sale`/`sell_direct` for any lot (`:36-40,321-322`) and `specialty_sale` for graded/malting lots (`:41-46,323-332`). [[lat.md/agent-readiness#Strictly crops-only farmer]]
- For apiary, a `withdrawalActive` boolean *is* observable (`src/farmbench/engine/observe.ts:757-759`), proving the pattern the persona needs exists elsewhere.

## What is broken or missing for an AI agent

- **No PHI/spray-interval view.** `FieldObservation` (`observe.ts:672-707`) has no spray history or `phiDays`/`daysUntilPHI` field. The only place PHI is computed is the harvest settlement path (`src/farmbench/engine/crop-completion.ts:861-882`), which reads `state.workOrders` that the agent sees only as ids (`observe.ts:1233`). An agent cannot tell that a field is inside a spray interval before calling harvest. [[lat.md/compliance-trade#Application label checks]]
- **No wet-held-lot view.** `buildObservation` exposes no inventory lot lines at all — no `moisturePct`, `grade`, `wetHoldingHours`, `wetHoldingLimitHours` or `mycotoxinRisk`. The per-lot grade/moisture/dock view exists in `src/farmbench/engine/zone-observability.ts:255-277` but is a `realism_v1` zone view, not the standard `FieldObservation`. [[lat.md/tool-domains#Schema fallbacks]]
- **No `sell_spot` enabling opportunity.** `PROFIT_OPPORTUNITIES` (`profit-opportunities.ts:16-307`) has `direct_sale`, `specialty_sale`, `contract_sale`, `negotiation` but no `sell_spot` entry, so the main graded-grain sale route is not pre-advertised with a prerequisite label. Grade outcomes and buyer terms are not previewed; `reputation` gives only a band.
- **No residue-status view for herds.** `apiary` carries `withdrawalActive` but `herds` (`observe.ts:708-748`) carries no treatment/withdrawal field, so the agent cannot see the condition that drives `matchingWithdrawalActive` (`src/farmbench/engine/food-safety.ts:62-74`) before a `sell_product` call. [[lat.md/compliance-trade#Food safety]]
- `src/farmbench/tools/input-schema-fallbacks.ts`/`.json` (`ALL_TOOL_ARG_KEYS` at `:241`, `TOOL_ARG_KEYS_BY_NAME` at `:11`, merged into registry schemas at `src/farmbench/tools/registry.ts:297-298`) exposes handler arguments, but it cannot expose information the observation never computes — there is no `lotId`/`grade` preview argument to send because no read tool returns the graded lot. [[lat.md/tool-domains#Schema fallbacks]]

## How to fix

- Add `phiDaysRemaining`, `lastSprayProductId` and `phiViolated` to `FieldObservation` (`observe.ts:672-707`), computed from the same completed-spray scan used at harvest (`crop-completion.ts:861-882`); surface as an alert with `enablingTool: 'wait'`/`'harvest_field'`.
- Add an `inventory` observation array with `lotId`, `crop`, `grade`, `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours` and `mycotoxinRiskIndex(...)`; for herds add `withdrawalActive` from `herdWithdrawalActive`.
- Add a `spot_sale` entry to `PROFIT_OPPORTUNITIES` (`tool: 'sell_spot'`, `requires: 'a graded lot and a current elevator quote'`) and include the engine grade-adjusted quote in the observation so the agent can compare lot book value to the quote before selling.

## Evidence

Source-verified: `observe.ts:45,667-748,900-1021,1120,1215-1246`; `profit-opportunities.ts:16-40,321-332,526-540`; `crop-completion.ts:861-882`; `food-safety.ts:62-74`; `zone-observability.ts:255-277`; `input-schema-fallbacks.ts:11,241`; `registry.ts:297-298`. One seed-1 driver probe completed 1460 ticks (folder README); runtime is not reproducible (EIO documented in brief), so orientation claims rest on source.

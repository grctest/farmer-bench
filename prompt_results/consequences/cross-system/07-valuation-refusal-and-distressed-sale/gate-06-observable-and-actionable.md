# Gate 6 - Observable and actionable

**Verdict: PASS** (one recovery hint is a read-only tool; F-07-06)

**Evidence class: source-verified**

Run identity: seed `1`, `realism_v1`, canonical opening, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days.

## Trace tuple

| Cause | Earliest disclosure | Exact symbol | Enabling tool resolution |
|---|---|---|---|
| Low grade / wet grain / heat damage | Field and sales slices, lot quality fields in the observation | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` | `manage_storage` (`dry_batch`) via the `ELEVATOR_REJECTED` gate and `noticeEnablingTool` |
| Hold / residue / quarantine / withdrawal | Food-safety status read and herd detail | `src/farmbench/tools/registry/w3-read-tools.ts` `get_food_safety_status`; `src/farmbench/engine/observe-views.ts#herdWithdrawalClocks` | `get_food_safety_status`, `sample_lot`, `dispose_contaminated_eggs` |
| Standstill / quarantine on animals | Herd observation + gate code | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` | `manage_livestock action:standstill_status` / `inspect` |
| Buyer suspension | Market standing read and observation alert | `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | `appeal_contract_default` for a listed buyer; `get_market_standing` for a score-band blacklist (no appeal action - F-07-06) |
| Missed delivery window | `DELIVERY_WINDOW_MISSED` notice with posted cents | `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` | `MARKET_REALIZED_LOSS_ENABLING_TOOL` on the notice |
| Lien / collateral sale | Sale tool refusal | `src/farmbench/engine/lender.ts#lienSaleStatusForLot` (`enablingTool` `pay_off_lien` then `release_lien`) | `pay_off_lien`, `release_lien` |
| Forced-liquidation window | Named deadline on the wall | `src/farmbench/engine/scoring.ts#forcedWindowDeadline` (observability only, posts no haircut) | `sell_spot` |
| Deadline wall | Named deadlines from persisted records | `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `#scheduledDeadline` | each row's `enablingTool` |
| Elevator choice | Ranked buyer matrix | `get_elevator_matrix` in `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` | `haul_load`, `schedule_delivery`, `settle_elevator` |
| Notice integrity | Every notice/enabling hint validated against the live registry | `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`, `#installRegisteredToolNames`; `src/farmbench/engine/observe-alerts.ts#resolveEnablingTool` | phantom tool names are rejected or aliased (`src/farmbench/engine/enabling-tool-aliases.ts#ENABLING_TOOL_NAME_ALIASES`) |

## Gate checks

- **Cause, severity, ids, deadline and enabling tool are disclosed before the sale is lost.** Alerts carry ids and severity; `forcedWindowDeadline` carries `affectedIds`, `amountCents` (holding-minus-forced) and `severity`; named deadlines carry due day and tool; the withdrawal view names the blocking treatment and days remaining while the sale gate remains the authority.
- **Refusals are domain results, not harness aborts.** `src/farmbench/tools/tool-codes.ts#toolStatusForCode` classifies known non-harness codes as `rejected`; `#requireToolResultCode` throws only for an unregistered code (a real programming fault); `#classifyToolError` maps agent input to `VALIDATION_ERROR` and true faults to `HARNESS_ERROR`.
- **Actionability is checked, not assumed.** `noticeEnablingTool` resolves aliases and validates against the registry; `scripts/check-enabling-tools.ts` ratchets any refusal literal that fails to name a next tool.
- **Residual.** A buyer blacklisted by score band is told to call `get_market_standing`, a read-only tool. There is no state-changing appeal for that cause, so the observation names a diagnosis but not a recovery (F-07-06).

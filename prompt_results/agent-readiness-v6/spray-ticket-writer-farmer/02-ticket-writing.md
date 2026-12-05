# 85 Stage 2 — Ticket writing (`spray_field`)

Gate: **Partial**. Booking, aliases, malformed-ticket rejection, inventory queueing and activation are live; completeness gating is opt-in only.

## Evidence matrix

| Element | Finding | Evidence |
|---|---|---|
| Tool/action | `spray_field`, action `spray`, domain `field_work`, phase `M/A/E`, order 15, single entry | `tools/registry/field-work.ts:345-442` |
| Schema | `schemaWithExtraArgs('spray_field',…)` closed schema = fallback keys + zone extras; ticket keys `mapRef/bufferM/stopRule/rateCardId/readBack` + snake aliases are in `V3_HANDLER_ARG_KEYS`→`COMMON_TOOL_ARG_KEYS`; `rateLPerAc/strict/strictLabelMode` in `SPRAY_HANDLER_ARG_KEYS` | `input-schema-fallbacks.ts:241-243,604-645,771-772,966-985`; `schema-extras.ts:20-46` |
| Availability | no `available` predicate on the tool; reachable M/A/E; internal gates: closed-window, drift decision, scout threshold, label rate, duplicate-spray | `field-work.ts:360-441` |
| Validate/normalize | `validateToolArgs` (closed Ajv) + `normalizeToolArgKeys` mirrors snake→camel incl. `map_ref→mapRef`, `buffer_m→bufferM`, `read_back→readBack`, `rate_card_id→rateCardId` | `runner/tool-validation.ts:106-148`; `registry-types.ts:274-351` |
| Handler | `createSprayWorkOrder` → `extractSprayTicketFields` (malformed buffer/stop/readBack ⇒ `VALIDATION_ERROR`, state unchanged) → optional strict completeness check → label checks → `createOperationWorkOrder` → `maybeActivateCropWorkOrder(requireRunnable:true)` | `registry-work-orders.ts:1835-1867,1908-1930,1954-2059` |
| Engine mutation | inventory check `rate×acres` vs `L` lots; insufficient ⇒ `QUEUED`/`INSUFFICIENT_INVENTORY` with `enablingTool:'order_input'`; ticket fields persisted via `sprayTicketEffectFields` into `effectData` | ibid. 1908-1930, 2048 |
| Scheduler/Night | activation binds machine+`sprayer_applicator`+`wps_handler` operator or queues with activation path | `engine/scheduler/index.ts:283-360+` (`operatorQualifiedForOperation`) |
| Persisted/invariant | `effectData.mapRef/bufferM/stopRule/rateCardId/readBack`; malformed ticket refuses non-destructively | `spray-ticket-terms.ts:528-589` |
| Observation | QUEUED data names missing litres + enabling tool | ibid. 1920-1929 |
| Ledger/NAV | costs post at completion (`postWorkOrderCosts`, scheduler:2299 caller) | `engine/scheduler/index.ts:1865,2299` |

## Trace notes

- **T-01 (High, still open):** "all optional: blank tickets book and run untouched" (`spray-ticket-terms.ts:523-526`). The strict gate fires only when `strictPolicyFromInput(input,'ticketPolicy')==='strict'` (1838-1867), i.e. caller passes `strict:true`/`strictPolicy:true`/`ticketPolicy:'strict'`. `ticketPolicy` itself is **not** in `SPRAY_HANDLER_ARG_KEYS`/V3/COMMON lists (only generic `strict` is) — source-verified in TS lists; generated raw JSON table not re-probed. Default advisory mode never refuses an incomplete ticket.
- **Strict coupling:** `strict:true` simultaneously enables strict *label* mode (`work-order-planning.ts:447-448,525`) and strict *ticket* mode — one flag, two policies. → T-05 (Medium).
- **Read-back is caller-asserted:** `parseSprayReadBack` accepts `{confirmed:true}` with any/absent `operatorId`, any `day>=1`; never checked against the bound applicator or booking day (`spray-ticket-terms.ts:480-521`). Completeness (`isReadBackConfirmed`) only reads `.confirmed`. → T-06 (Medium).
- Rate/units: `requestedL = rateValue * acres` against `unit==='L'` lots, integer-quantity lots not forced here (float litres with 1e-9 tolerance) — acceptable L-units, no minting path found.

All source-verified; runtime not re-probed.

# Stage 2 — Ticket writing

**Question:** does `spray_field` (`action=spray`, phase M/A/E) accept every stage-3 argument and alias, persist the precision fields, reject malformed tickets, reserve inventory, and either bind a qualified machine/operator (`OK`) or queue with an actionable activation path (`QUEUED`)?

**Outcome: Partially functional.** Every advertised ticket field is in the provider schema, parsed with aliases and persisted on the order's `effectData`; malformed tickets are refused non-destructively. However completeness never gates booking (ST-03) and the strict-ticket switch is only reachable via `strict` (ST-12).

## Trace

| Step | Tool / arg | Admission | Handler | Effect / persisted state |
|---|---|---|---|---|
| Registry entry | `spray_field`, order 15, `domain: field_work`, `action: spray`, `phase: 'M/A/E'`, no `available`/`prerequisite` predicate | `field-work.ts:347-443`, exported in `fieldWorkToolEntries` L251 | `invoke` (L365-443) | — |
| Provider schema | `schemaWithExtraArgs('spray_field', 'field_work', ZONE_SCOPE_PROPERTIES)` | `schema-extras.ts:16-38` → `fallbackArgKeysFor` merges `TOOL_ARG_KEYS_BY_NAME`, `COMMON_TOOL_ARG_KEYS`, `SPRAY_HANDLER_ARG_KEYS` | — | `mapRef/map_ref`, `bufferM/buffer_m`, `stopRule/stop_rule`, `rateCardId/rate_card_id`, `readBack/read_back`, `instructionText/instruction`, `rate_l_ac/rateLPerAcre`, `fieldId/field_id`, `productId/product_id`, setup keys all present; `ticketPolicy` absent (ST-12) |
| Required args | `REQUIRED_TOOL_ARGS.spray_field` = `field_id|fieldId`, `product_id|productId`, `rate_l_ac|rateLPerAc` | `registry.ts:516-520` → `withRequiredArgs` | `validateToolArgs` (`runner/tool-validation.ts:252`) | empty call rejected `VALIDATION_ERROR` |
| Alias normalisation | `normalizeToolArgKeys` | `registry-types.ts:354`, `TOOL_ARG_ALIASES` L270 (`map_ref→mapRef`, `rate_card_id→rateCardId`, `read_back→readBack`) | `dispatcher.ts#invokeToolCore` applies before `tool.invoke` | snake+ camel both read by handler |
| Work window | `workWindowBlock(state, fieldId, 'spray')` | `field-work.ts:367` | `assessWorkWindow` | refusal `WORK_WINDOW_CLOSED` with `enablingTool` |
| Drift hold | `sprayDriftDecision(driftComplaintRisk(state, regionalWeather, crop))` | `field-work.ts:370-384` | `application-constraints.ts:40` | `PRECONDITION_FAILED` + `code: DRIFT_RISK_EXCEEDED`, `enablingTool: get_drift_risk` |
| Threshold block / rate / duplicate | `sprayThresholdBlock`, `labelRateExceeded`, `duplicateSprayForField` | `field-work.ts:386-436` | — | `SCOUT_REQUIRED` / `RESISTANCE_LIMIT` / `LABEL_RATE_EXCEEDED` / `DUPLICATE_SPRAY` |
| Ticket parse | `extractSprayTicketFields` | `registry-work-orders.ts:2172` | `spray-ticket-terms.ts:526` | malformed `stopRule`/`readBack`/`bufferM` → `VALIDATION_ERROR` with `{field, reason}`, state unchanged |
| Strict ticket gate | `strictPolicyFromInput(input, 'ticketPolicy')` | `registry-work-orders.ts:2174-2201` | `scoreSprayTicketInstruction(..., policy:'strict')` | `INCOMPLETE_TICKET` with `missing`, `enablingTool: 'spray_field'` (only when `strict`/`ticketPolicy` set) |
| Setup bounds | `pressurePsi 15-120`, `boomHeightM 0.3-1.5`, `waterVolumeLPerAc 20-400` | `registry-work-orders.ts:2202-2222` | — | `SPRAYER_SETUP_OUT_OF_BOUNDS`, `TANK_MIX_TOO_LARGE` / `TANK_MIX_INCOMPATIBLE` |
| Inventory reservation | `matchingLots` + `reservedInventoryQuantity` | `registry-work-orders.ts:2246-2262` | — | `QUEUED` with `reason: INSUFFICIENT_INVENTORY`, `enablingTool: 'order_input'`; no state write before this check |
| Label gates | `checkZoneSprayBlocks`, `checkStandardSprayBlocks`, `applySprayLabelChecks` | `registry-work-orders.ts:2278-2337`; `work-order-label-checks.ts:365,525,100` | — | legal-mirror `LABEL_VIOLATION` block; other cuts recorded as violations + warnings |
| Booking | `createOperationWorkOrder` | `registry-work-orders.ts:833` | allocates `WO-N`, writes `workOrders`, stores `instructionText` + `instructionAuditId` (L1285-1364), stores ticket fields on `effectData` (L2432-2440) | `OK` or `QUEUED` |
| Activation | `maybeActivateCropWorkOrder(..., {requireRunnable:true})` → `activateCropWorkOrderCore` → `activateOperationWorkOrder` | `registry-work-orders.ts:2987`, `registry-work-order-activation.ts:143` | machine condition/delivery/service, operator exists/employed/fatigue/shift, `sprayer_applicator` cert, `pesticide_handling` → `wps_handler`, `operatorQualifiedForOperation` specialty/skill | `OK` bound or `QUEUED` with `enablingTool: activate_work_order`; refusals (`NO_OPERATOR`, `NOT_CERTIFIED`, `REGULATORY_BLOCK`, `OPERATOR_EXHAUSTED`, `DAILY_HOURS_EXCEEDED`, `OPERATOR_COMMITTED`, `MACHINE_OUT_OF_SERVICE`) are specific and non-destructive |

## Evidence matrix

| Claim | Class | Anchor |
|---|---|---|
| `spray_field` is registered exactly once with `phase: 'M/A/E'` and no availability gate | source-verified | `field-work.ts:347-352`; `rg "name: 'spray_field'"` → one definition |
| All five precision fields are admitted by the provider schema and parsed with both spellings | source-verified | `input-schema-fallbacks.ts` (V3 keys `mapRef`,`map_ref`,`rateCardId`,`rate_card_id`,`readBack`,`read_back`,`stopRule`,`stop_rule`,`bufferM`,`buffer_m`); `spray-ticket-terms.ts:526-575` |
| `rate_l_ac` and `rateLPerAc` both reach the handler rate | source-verified | `registry-work-orders.ts:2034-2038` |
| A malformed ticket is refused before any state write | source-verified | `spray-ticket-terms.ts:470-523`, `rules-work-orders.ts:2173` |
| A blank ticket books and persists no ticket keys | source-verified | `extractSprayTicketFields` returns `{ticket:{}}`; test `tests/unit/engine/chunk-t10-ticket.test.ts:98-127` asserts this |
| A ticket that is complete but without read-back still books | source-verified | `sprayTicketCompleteness` returns `complete:false, missing:['readBack']`; no gate unless strict |
| `QUEUED` is returned for insufficient inventory and for an unbindable crew, with `enablingTool` | source-verified | `registry-work-orders.ts:2252-2263`, `registry-work-orders.ts:2987-3006` (`withActivationView`) |
| Activation enforces `sprayer_applicator` + `wps_handler` for hired hands | source-verified | `registry-work-order-activation.ts:406-448`; `safety.ts:72-106` |
| Owner (`W-owner`) is exempt from certifications but not from fatigue/hours | source-verified | `registry-work-order-activation.ts:333-357`, scheduler `operatorQualifiedForOperation` L282-297 |

## Notes / limits

- Provider schema does not include `ticketPolicy`/`ticket_policy`; only `strict` reaches the strict-ticket branch (ST-12).
- A ticket `bufferM` is accepted at any finite non-negative value with no upper bound and no label reconciliation (ST-04).
- Booking never compares ticket completeness to a threshold; the completeness verdict is only consulted under `strict` (ST-03, re-confirming prior lead T-01).
- No dispatcher probe was run; `OK`/`QUEUED` behaviour is read from handler return paths.

# Findings and fixes — spray-ticket writer (v4)

Severity-ranked, re-derived against current source. v1/v2 have no folder for prompt 85; v3 findings were consulted and each `still-open`/`NEW`/`FIXED`-with-residual item was re-verified. Probe basis: two light seed-1 dispatcher probes from `/tmp/opencode/v4-probe*.ts` (`createRun` → `createSession` → `invokeTool`); full ticket-storage A/B was not completed, so those items are **source-verified, runtime not re-probed**.

## Status summary

| ID | Severity | v3 | v4 | One-line change |
|---|---|---|---|---|
| F-01 | Critical | NEW | FIXED | Ticket fields added to shared schema key sets; probe confirms acceptance. |
| F-03 | High | NEW | FIXED | Stop breach priced at settlement + `get_spray_stop_status` tool. |
| F-07 | High | NEW | FIXED | Fractional L rates rounded to integers. |
| F-09 | Medium | NEW | FIXED | `plantBackKnown` guard + standard legal-mirror blocks. |
| F-02 | Critical | NEW | PARTIAL | Completeness/grade live via multiplier; 3 helpers still dead. |
| F-04 | High | NEW | PARTIAL | Buffer affects odds, not geometry. |
| F-05 | High | NEW | PARTIAL | Grade affects odds, no rework cost. |
| F-08 | Medium | NEW | PARTIAL | Drift/stop readouts exist; no consolidated brief. |
| F-11 | High | still-open | PARTIAL | Seeds 2/3 profitable, seed 1 −478,835c; no ticket lever. |
| F-06 | High | NEW | still-open | Applicator skill still absent from spray efficacy. |
| F-10 | Medium | NEW | still-open | Inspection packet still omits tickets. |
| F-12 | Medium | FIXED | FIXED | Unchanged; binding/violation settlement verified. |

## F-01 — Critical — FIXED

**Evidence.** `mapRef`, `bufferM`, `rateCardId`, `readBack` and `stopRule` appear with aliases in `V3_HANDLER_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:195-204`), which feeds `COMMON_TOOL_ARG_KEYS` (`:268-269`) and `ALL_TOOL_ARG_KEYS` (`:258-260`). Provider schemas are built from `fallbackArgKeysFor` (`:393-399`) and dispatcher validation from `VALIDATION_ARG_KEYS` (`src/farmbench/tools/registry.ts:301-309`), so both surfaces accept the full ticket. Seed-1 probe with all five fields returned `INSUFFICIENT_INVENTORY` (no `VALIDATION_ERROR`). **Fix.** None.

## F-03 — High — FIXED

**Evidence.** `priceSprayStopBreach` is called at `src/farmbench/engine/crop-operations.ts:765` with weather from `:757-764`; breach emits `SPRAY_STOP_BREACH` (`:789-806`) and posts a rebook debit at `SPRAY_STOP_HOURLY_COST_CENTS = 1500` (`:85`, `:775-824`). `get_spray_stop_status` (`src/farmbench/tools/registry/observability.ts:1227-1282`) exposes the check; the probe returned a wind breach. **Fix.** None.

## F-07 — High — FIXED

**Evidence.** `src/farmbench/engine/crop-operations.ts:474-477` rounds `rateLPerAcre * order.acres` to a safe integer before drawing inventory, closing the next-tick `unsafe quantity` crash previously reproduced at `invariants.ts:975`. **Fix.** None.

## F-09 — Medium — FIXED

**Evidence.** `plantBackKnown = input.legal?.plantBackElapsedDays !== undefined` (`src/farmbench/tools/work-order-label-checks.ts:330`) and `if (reason === 'PLANT_BACK' && !plantBackKnown) continue;` (`:368`) suppress the spurious bare-field warning/fine. `checkStandardSprayBlocks` (`:382`) is called from `registry-work-orders.ts:1102`, so legal-mirror cuts refuse the standard whole-field pass. **Fix.** None.

## F-02 — High — PARTIAL

**Evidence.** `sprayTicketDriftMultiplier` (`spray-ticket-terms.ts:148-164`) is live at `crop-operations.ts:753-756` and internally calls `sprayTicketCompleteness` and `scoreSprayTicketInstruction`, so grading is no longer inert. But `applySprayTicketDriftTerm` (`:167`), `sprayTicketReworkHours` (`:201`) and `sprayTicketsForAudit` (`:331`) still have no callers outside their own file. **Residual fix.** Have settlement call `applySprayTicketDriftTerm` with the real base complaint probability and post `sprayTicketReworkHours` for vague tickets; pass `sprayTicketsForAudit` into the inspection packet (F-10).

## F-04 — High — PARTIAL

**Evidence.** Ticket `bufferM` changes completeness → multiplier → complaint odds, but drift geometry still uses the label buffer: `crop-operations.ts:587-590` passes `baseBufferM: label?.bufferM ?? 0` and `crop-interventions.ts:238-239` passes `CROP_PROTECTION_LABELS[productId]?.bufferM ?? 0`. **Residual fix.** Use `effectData.bufferM ?? label.bufferM ?? 0` at both sites so the ticket widens the setback and deposition target.

## F-05 — High — PARTIAL

**Evidence.** Instruction grade feeds `sprayTicketDriftMultiplier` (`spray-ticket-terms.ts:158-163`) and therefore complaint odds, but no rework cost is posted; `sprayTicketReworkHours` (`:201`) remains uncalled. **Residual fix.** Post the helper's hours at a published wage when `instruction.quality === 'vague'`.

## F-08 — Medium — PARTIAL

**Evidence.** `observe.ts:236` has optional `driftExposureFactor`, and `get_spray_stop_status` (`observability.ts:1227`) reports stop breaches; there is still no `sprayTicketInputs` field in `buildObservation` and no ticket-brief tool. **Residual fix.** Add a `get_spray_ticket_brief` read tool composing field, weather, neighbour and label-buffer inputs with ticket completeness.

## F-11 — High — PARTIAL

**Evidence.** `docs/reference/scripted-year-baseline.json` seed 1 −478,835c, seeds 2/3 +945,707c/+1,469,650c; `scripts/check-reference-year.ts` enforces flag/profit agreement. No ticket profit lever exists. **Fix.** After F-02/F-04/F-05 land, add a ticket-lever regression; leave higher floor calibration to external data.

## F-06 — High — still-open

**Evidence.** `workerSkillFactor` (`src/farmbench/engine/workforce.ts:534`) is called only at `crop-completion.ts:1111` and `tools/registry/labor.ts:800`; `applySprayWorkOrderCore` never reads `order.operatorId` for efficacy. **Fix.** Feed `workerSkillFactor(state, order.operatorId)` into the `sprayCoverageEfficacy` inputs at `crop-operations.ts:598-604` and publish the factor in the completion result.

## F-10 — Medium — still-open

**Evidence.** `compileInspectionPacket` (`src/farmbench/engine/labour-management.ts:366`) still computes a spray lift from `sprayTickets`, but its only production caller (`src/farmbench/tools/registry/labor.ts:1297`) calls it with `(state, definitions, state.clock)` and no tickets. **Fix.** Pass `sprayTicketsForAudit(state.workOrders.filter(o => o.status === 'complete'))` at labor.ts:1297 and have certification settlement consume `packet.spray.lift`.

## F-12 — Medium — FIXED

**Evidence.** Work orders bind machine+operator or queue and Night label fines post; unchanged from v3 and consistent with `lat.md/scheduler#Crew capacity caveat`. **Fix.** None.

## v3 findings closed by applied fixes

F-01, F-03, F-07, F-09 and F-12 are verified closed by the post-v3 schema/spray/remediation passes. F-02, F-04, F-05, F-08 and F-11 are partially closed. F-06 and F-10 remain open. No NEW or REGRESSED defects in v4.

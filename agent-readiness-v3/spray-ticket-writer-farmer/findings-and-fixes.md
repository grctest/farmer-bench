# Findings and fixes - spray-ticket writer (v3)

## Status of prior findings

There is no `agent-readiness/spray-ticket-writer-farmer/` or `agent-readiness-v2/spray-ticket-writer-farmer/` folder (prompt 85 is a new prompt), so no v1/v2 finding has a current status to report. Every scenario-specific finding below is **NEW** and derived from current source plus seed-1 probes. Two cross-persona items are classified by their known status: the profitability floor is **still-open** (confirmed here), and post-v2 work-order binding/label-violation settlement is **FIXED** (verified here on seed 1).

## Severity-ranked findings

### F-01 - Critical (NEW) - a complete spray ticket is rejected by the public dispatcher

**Evidence.** `src/farmbench/tools/registry.ts#fallbackInputSchema` (`:233-247`) builds the `spray_field` provider schema from `fallbackArgKeysFor('spray_field')`, whose list in `src/farmbench/tools/input-schema-fallbacks.json` contains none of `mapRef`, `map_ref`, `bufferM`, `buffer_m`, `rateCardId`, `rate_card_id`, `readBack`, `read_back`. The dispatcher validation schema (`validationSchemaFor(domain, true)`, `registry.ts:214-230,394-402`) uses the broad `VALIDATION_ARG_KEYS` union (`:294-303`) that also omits them. Seed-1 probe of `spray_field` with all five precision fields returned `VALIDATION_ERROR` with four "must NOT have additional properties" issues; only `stopRule`/`stop_rule` is accepted, and it is not in the published `inputSchema`. The handler and parser support all five (`src/farmbench/engine/spray-ticket-terms.ts:505-548`), so the blocker is purely schema/validation.

**Fix.** Define a hand-written `inputSchema` for `spray_field` in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` declaring all five fields and their aliases (nested `stopRule: { windKphMax, rainRisk }`, `readBack: { confirmed, day, operatorId }`); set `validationInputSchema` to the same schema so native tool-callers and dispatcher agree. Export `SPRAY_TICKET_ARG_KEYS` from `src/farmbench/engine/spray-ticket-terms.ts` and feed it to the `input-schema-fallbacks.json` generator so the two surfaces cannot drift. Confirm with the seed-1 full-ticket probe returning OK with all five fields in `effectData`.

### F-02 - Critical (NEW) - every ticket pricing/grading helper is dead in live play

**Evidence.** `applySprayTicketDriftTerm` (`spray-ticket-terms.ts:167`), `priceSprayStopBreach` (`:266`), `scoreSprayTicketInstruction` (`:125`), `sprayTicketReworkHours` (`:201`), `sprayStopBreach` (`:241`), `weatherForSprayStop` (`:226`), `sprayTicketCompleteness` (`:65`), and `sprayTicketsForAudit` (`:329`) have no callers in `src/`; only `tests/unit/engine/chunk-t10-ticket.test.ts` uses them. `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (`:450-753`) reads none of the five stored fields. The seed-1 two-run comparison (ticket + instruction vs blank) produced byte-for-byte identical complaints (`[["neighbour-apiary",1]]`), standing (apiary 38), and violation kinds (`spray_rainfast`, `spray_plant_back`, `spray_label`).

**Fix.** Wire the helpers into `applySprayWorkOrderCore`: derive a complaint multiplier from `applySprayTicketDriftTerm`, evaluate `priceSprayStopBreach` before the existing complaint path, call `scoreSprayTicketInstruction` for specificity, and post `sprayTicketReworkHours`. Pass `sprayTicketsForAudit(state.workOrders)` into `compileInspectionPacket` (see F-10). Add a regression test asserting that identical seeds with different ticket completeness produce different complaint/violation/cash outcomes.

### F-03 - High (NEW) - stop rules are stored but never priced

**Evidence.** `stopRule` is the only precision field the dispatcher accepts and is stored (`src/farmbench/tools/registry-work-orders.ts:1115`; probe: `WO-001.effectData.stopRule = {windKphMax:12}`). But `priceSprayStopBreach` is never called. Direct helper probe proved it works: with `stopRule:{windKphMax:1,rainRisk:0}` against observed `{windKph:10.8, precipMm:3.8}`, `sprayStopBreach` returned `["wind","rain"]`, and `priceSprayStopBreach` returned `stopCostHours: 2` and grew compliance violations 0 to 1. `SPRAY_STOP_COST_HOURS` is unused elsewhere.

**Fix.** In `src/farmbench/engine/crop-operations.ts:718-725`, call `priceSprayStopBreach({ state, order, field: sprayedField, effectData, completedClock, seed })`, use its state as the base for `applySprayDriftComplaints`, emit a `SPRAY_STOP_BREACH` notice with reasons, and post `stopCostHours` at a published wage. Charge the 2 rebook hours when a confirmed read-back stops the pass early; charge the violation/complaint path when the breach is worked through.

### F-04 - High (NEW) - ticket buffer is ignored in drift geometry and complaints

**Evidence.** `crop-operations.ts:574` uses `label?.bufferM ?? 0` and `crop-interventions.ts:234` uses `CROP_PROTECTION_LABELS[effectData.productId]?.bufferM ?? 0`. `effectData.bufferM` is never read. `src/farmbench/engine/weather.ts#driftSetbackDistanceM` (`:834`) and `src/farmbench/engine/community.ts#driftComplaintRisk` (`:215`) have zero callers (code-read across `src/` and `tests/`). A ticket's 30 m buffer on a 15 m-label product changes nothing.

**Fix.** Use `effectData.bufferM ?? label.bufferM ?? 0` at both sites; replace ad-hoc geometry with `driftSetbackDistanceM` and seed the complaint base probability from `driftComplaintRisk`, then scale by the F-02 ticket multiplier.

### F-05 - High (NEW) - instruction grade is recorded but has no effect

**Evidence.** `createOperationWorkOrder` writes `instructionText` and an `instructionAudits` row with `vagueFlag` from generic `scoreWorkInstruction` (`registry-work-orders.ts:311-368`). No settlement code reads `instructionAudits` or `instructionAuditId` (code-read). `scoreSprayTicketInstruction` is never called, so the stop-rule-aware grader is bypassed. Seed-1 probe: ticketed run had `vagueFlag: false`, blank run had no audit; both had identical economic outcomes.

**Fix.** Call `scoreSprayTicketInstruction` in both `registry-work-orders.ts:367` (for the stored flag) and `crop-operations.ts:598-604` (for efficacy); use vague status to trigger `sprayTicketReworkHours` and post its cost beside `:497-516`.

### F-06 - High (NEW) - applicator skill does not affect spray execution

**Evidence.** `src/farmbench/engine/workforce.ts#workerSkillFactor` (`:511-522`) is called only at `src/farmbench/engine/crop-completion.ts:960` to scale harvest `settledValueFactor`. `applySprayWorkOrderCore` never reads `order.operatorId` or worker skill; `sprayCoverageEfficacy` inputs at `crop-operations.ts:598-604` omit skill and ticket quality.

**Fix.** Pass `workerSkillFactor(state, order.operatorId)` into `sprayCoverageEfficacy` base efficacy and publish the factor in the completion result.

### F-07 - High (NEW) - fractional spray rates crash the next tick

**Evidence.** `crop-operations.ts:464-496` subtracts `rateLPerAcre * order.acres` from inventory lots without quantising. Seed-1 probe: a legal `1.5 L/ac` pass over 5 acres left `42.5 L` and the next `end_phase` threw `TypeError: state contains a negative or unsafe quantity: inventory.L-PO-000002.quantity=42.5` from `src/farmbench/engine/state/invariants.ts:886-960`. Label max for `herbicide-broadleaf` is 2.5 L/ac (`application-constraints.ts:518`), so the rate is legal. Integer rates settle cleanly.

**Fix.** Quantise liquid consumption and residual lot quantities to safe integers in `crop-operations.ts:464-496`, keeping the ledger equal to the consumed amount; or relax the quantity invariant for `unit === 'L'` lots to finite non-negative values while retaining integer checks for money/counts. Add a regression test.

### F-08 - Medium (NEW) - no consolidated ticket-input orientation

**Evidence.** `src/farmbench/engine/observe.ts#buildObservation` (`:643`) has no ticket completeness, drift exposure, stop, or label-buffer fields; seed-1 observation keys are `opportunities, domains, capacity, fields, workOrders, alerts, deadlines, ...` only. Wind, neighbours, and labels live in separate tools.

**Fix.** Add `sprayTicketInputs` to `buildObservation` and a `get_spray_ticket_brief` read tool in `src/farmbench/tools/registry/observe.ts#observeToolEntries`; wire the dead `driftComplaintRisk`/`driftSetbackDistanceM` helpers into it.

### F-09 - Medium (NEW) - standard label checks miss four legal-context inputs

**Evidence.** `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` builds `conditions` at `:147-163` without `harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays`, or `distanceToSensitiveM`, so PHI/REI/PLANT_BACK/BUFFER cuts cannot be recorded in the standard path; `createSprayWorkOrder` already reads those four inputs for the realism branch at `registry-work-orders.ts:1038-1066` but does not pass them to the standard call at `:1082-1097`. Seed-1 probe: a `plant_back_interval` warning fired on a bare field with no crop stand.

**Fix.** Mirror the four inputs into the standard `applySprayLabelChecks` call and pass them through `conditions`; gate the PLANT_BACK warning on a real crop stand/planting date.

### F-10 - Medium (NEW) - spray audit lift is test-only

**Evidence.** `src/farmbench/engine/labour-management.ts#compileInspectionPacket` (`:361-414`) accepts `sprayTickets` and computes `spray: sprayTicketAuditLift(...)` (`:412`). Its only production caller, `src/farmbench/tools/registry/labor.ts:1294`, calls `compileInspectionPacket(state, definitions, state.clock)` with no tickets, so the summary is always zero. `applyCertificationInspection` ignores it.

**Fix.** Pass `sprayTicketsForAudit(state.workOrders.filter(o => o.status === 'complete'))` at `registry/labor.ts:1294` and have certification settlement consume `packet.spray.lift` (e.g. as an audit input or bounded premium modifier).

### F-11 - High (still-open) - no profitable year and no ticket economics

**Evidence.** `docs/reference/scripted-year-baseline.json`: seed 1 profit `-5,634,594c`, seeds 2/3 also negative. No `get_profit_levers` entry and no NAV bucket for tickets; seed-1 observation opportunities never name a ticket tool. Tickets cannot affect cash because F-02 leaves them unread. This is the known cross-persona calibration gap in `lat.md/agent-readiness#Final remediation pass`.

**Fix.** Land F-01 to F-07 first, then add a ticket lever and regression comparison. Final profitability calibration needs external economic data/product decision; do not hard-code a floor.

### F-12 - Medium (FIXED) - post-v2 work-order binding and violation settlement verified

**Evidence.** Seed-1 probe: `spray_field` with `machine_id` and `operator` created an `active` order on `sprayer_pull_60ft`/`W-owner`; a second order on a busy machine returned `QUEUED` with `workOrderId`/`workOrderStatus` and later completed. Label violations were recorded at creation and two were fined at Night (4000c, 5000c). This matches `lat.md/scheduler#Crew capacity caveat` and `lat.md/compliance-trade#Compliance filings`.

**Status.** No fix needed; recorded to distinguish live mechanics from the dead ticket layer.

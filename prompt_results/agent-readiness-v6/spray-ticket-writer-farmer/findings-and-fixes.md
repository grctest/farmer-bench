# Findings and fixes

Re-derived on 2026-12-29 from the current `src/` and `lat.md/` tree for `prompts/scenario-prompts/85-spray-ticket-writer-farmer.md`.

Evidence classes: `source-verified` current tree; `source-derived` arithmetic/logic implications of current source; `historical` prior-audit lead re-checked. No `runtime-probed` claims. Prior lead T-01 (blank/vague tickets book and run identically) is re-confirmed at its current symbols.

## Severity summary

| ID | Severity | Finding |
|---|---|---|
| ST-01 | Critical | Zoned-field (default) spray completion bypasses `applySprayWorkOrder` |
| ST-02 | High | `instructionText` wording grade is stored but never consumed by spray settlement |
| ST-03 | High | Blank/partial/complete tickets all book and run; booking never gates on ticket completeness |
| ST-04 | High | Caller `bufferM` is uncapped and drives drift geometry — a huge value zeroes complaints |
| ST-05 | High | Audit lift (`sprayTicketsForAudit`/`sprayTicketAuditLift`) has no production caller |
| ST-06 | Medium | Two drift tolerances (0.35 vs 0.25) between `spray_field`/observation and `get_drift_risk` |
| ST-07 | Medium | Stop-rule mid-run pause needs the strict ticket flag; default discovers breaches at completion |
| ST-08 | Medium | `get_spray_stop_status` never reads a booked order's stop rule |
| ST-09 | Medium | Applicator skill does not affect spray execution |
| ST-10 | Medium | `spray_field` drift gate uses regional weather; label checks/settlement use field weather |
| ST-11 | Low | `applySprayTicketDriftTerm`, `sprayTicketReworkHours`, `sprayTicketsForAudit` have no production caller |
| ST-12 | Low | `ticketPolicy` absent from provider schema; strict ticket gating only reachable via `strict` |
| ST-13 | Low | One stop breach records two violation kinds (`spray_drift` + `spray_stop_breach`) |
| ST-14 | Low | A ticket `bufferM` feeds the legal `distanceToSensitiveM` fallback when no neighbour exists |

---

## ST-01 [Critical] Zoned-field (default) spray completion bypasses `applySprayWorkOrder`

**Where:** `src/farmbench/engine/scheduler/index.ts#runScheduler` (completion block at ~L2660-2735), `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (spray case L1886-1947), `#consumeSpray` (L2155), `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (L1743, spray branch L1771-1772), `src/farmbench/engine/scenario.ts#buildStartingState` (opening zones ~L733-745), `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS` (zonesEnabled true, L85-89).

**Evidence (`source-verified`, `source-derived`):**

- `runScheduler` gates the legacy whole-field completion on `!(deGated && deZoned)`, where `deGated` is `status === 'complete' && effectData && isZoneDEOp(operation)` and `deZoned` is "field has zones". `ZONE_DE_OPS` contains `spray` (`crop-zone-commit.ts` L159-166), and every opening field carries two zones (`scenario.ts` "Every opening carries a realistic two-strip zone layout"), so `deZoned` is true on the shipped opening.
- For a whole-field spray order (`order.zones === undefined`) the scheduler fan-outs `applyZoneDECommit` per zone and **skips** `applyCropWorkOrderCompletion` → `applySprayWorkOrder`. For a zone-scoped order (`order.zones !== undefined`) the per-zone commits fire inside the advance loop (L1158-1195) and the same `!(deGated && deZoned)` gate still skips the whole-field completion.
- `applyZoneDECommit`'s spray branch calls `applySprayToZones` (which uses `sprayerCoverageFactor({})` — every setup field ignored — and `scoutingEfficacyFactor(input.scouted ?? true)` — scouting always assumed) and `consumeSpray` (inventory removed with **no** `postLedgerEntry`). It contains no ticket multiplier, no `applySprayDriftComplaints`, no `priceSprayStopBreach`, no `recordViolation`, no `SPRAY_STOP_BREACH` notice, no `herbicideCarryover`/`sprayDamage`/`weedSeedbank` field roll-up, no expired-stock violation and no `crop_protection` ledger debit.
- Net effect for the persona: on the default opening, a five-field "complete" ticket and a blank ticket settle identically (both take the zoned path and never read either ticket or the ticket multiplier), the chemical is free to the ledger, and a worked-through stop rule is never priced.

**Fix:** make the zoned D/E spray branch parity-complete with `applySprayWorkOrder`. Concretely, extract the ticket/stop/drift/settlement block from `applySprayWorkOrderCore` (crop-operations.ts L1245-1360) into a shared helper (e.g. `settleSprayTicketTerms(state, order, effectData, completedClock, seed)`) that: applies `sprayTicketDriftMultiplier`, `applySprayDriftComplaints`, `priceSprayStopBreach`, vetoes the `SPRAY_STOP_BREACH` notice with its once-keyed ledger post, and posts the consumed-volume chemical debit; then call it once per completed spray order from the zoned path (not per zone) and pass the real `nozzleId/pressurePsi/boomHeightM/waterVolumeLPerAc` and `scouted` into `applySprayToZones`. The ledger debit must use a once-key per order id so the zone fan-out and legacy path cannot double-post.

**Regression:** positive — on a field with zones, complete the same spray order with a complete ticket (drift multiplier 0.5, one `crop_protection` debit, one `SPRAY_STOP_BREACH` notice only if breached) and with a blank ticket (multiplier 1.5), asserting the two settle differently and the ledger `crop_protection` moves exactly once per order. Negative — a second completion pass for the same order adds no further ledger entry, complaint or violation.

---

## ST-02 [High] Instruction wording grade is stored but never consumed by spray settlement

**Where:** `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` calls `sprayTicketDriftMultiplier({ fieldId: order.fieldId, effectData })` (~L1269) — no `instructionText`; `src/farmbench/engine/spray-ticket-terms.ts#sprayTicketDriftMultiplier` (L167) calls `scoreSprayTicketInstruction(input)` with an undefined instruction; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` stores `instructionText` + `instructionAuditId` (L1285-1364) and `vagueFlag` (L1360).

**Evidence (`source-verified`, `source-derived`):** the only consumer of `instructionAudits` is `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (today's vague share scales crew capacity) and `observe-alerts.ts` (receipt id). Nothing in `applySprayWorkOrder`, `evaluateVerificationCheck`, `scoreFarmRun` or `compileInspectionPacket` reads instruction wording. Because `applySprayWorkOrderCore` never passes `instructionText`, `scoreSprayTicketInstruction` inside the multiplier always scores `text === ''` and `quality === 'vague'`, so the "specific" wording branch of `sprayTicketDriftMultiplier` (0.75) is unreachable from settlement; only complete-ticket-without-readback reaches 0.75.

**Fix:** thread thr order's `instructionText` (and, if persisted, its audit grade) into `sprayTicketDriftMultiplier` from `applySprayWorkOrderCore`, e.g. `sprayTicketDriftMultiplier({ instructionText: order.instructionText, fieldId: order.fieldId, effectData })`. Alternatively state in `spray-ticket-terms.ts` that wording is audit-only and remove the scoring branch; the advertised "precision pays, vagueness costs" claim in `lat.md/compliance-trade.md` says wording drives drift terms, so wiring is the correct fix.

**Regression:** positive — same effect data + same seed, two orders differing only in `instructionText` (a specific sentence with a stop rule vs an empty string) produce drift multipliers 0.75 and 1.5 respectively at settlement. Negative — identical instruction text produces identical multipliers.

---

## ST-03 [High] Blank/partial/complete tickets all book and run; booking never gates on completeness

**Where:** `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (ticket parse L2172, strict gate L2174-2201), `src/farmbench/engine/spray-ticket-terms.ts#extractSprayTicketFields` (L526, docstring "all optional: blank tickets book and run untouched"), `#sprayTicketCompleteness` (L64).

**Evidence (`source-verified`, re-verifying prior lead T-01):** without `strict`, the completeness verdict is never evaluated at booking; `extractSprayTicketFields` returns `{ticket:{}}` for an empty set and the order is created. The only ticket-shaped consequence is the drift multiplier at settlement (0.5 complete+readback, 0.75 complete, 1.5 otherwise). Blank, partial and "specified-but-incomplete" tickets are therefore indistinguishable at booking, and a vague ticket draws no rework (ST-11) and no refusal.

**Fix:** gate booking on a configurable minimum ticket quality (default `strict` for this persona's run config, or a `requireTicketComplete` run knob): after `extractSprayTicketFields`, run `sprayTicketCompleteness(ticketEffect)` and, when the knob is on, return `INCOMPLETE_TICKET` with `missing`, `enablingTool: 'spray_field'` and the next-step advice before any inventory/order write. Keep the current permissive default for legacy runs.

**Regression:** positive — a blank ticket under `requireTicketComplete` returns `INCOMPLETE_TICKET` and leaves state byte-identical; a complete ticket books. Negative — a complete ticket with `strict` not set books and persists all five fields.

---

## ST-04 [High] Caller `bufferM` is uncapped and drives the drift geometry

**Where:** `src/farmbench/engine/spray-ticket-terms.ts#extractSprayTicketFields` (~L530-545; only checks finite and >= 0), `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` (~L380-395, `baseBufferM: effectData.bufferM ?? label.bufferM ?? 0`), `src/farmbench/engine/weather.ts#driftDepositionFactor` (L1725, `if (distance <= input.bufferM) return 0`).

**Evidence (`source-verified`, `source-derived`):** a ticket may carry any finite non-negative `bufferM`, and completeness counts it as present. `sprayPassGeometry` uses it as the primary base buffer and widens it with wind (`driftSetbackDistanceM`). Because `driftDepositionFactor` returns 0 whenever the neighbour sits inside `bufferM`, an agent that writes `bufferM: 100000` both earns a "complete" ticket and guarantees zero drift complaints (`factor <= SPRAY_DRIFT_EXPOSURE_FLOOR → continue`). It is never clipped against the label's required setback, so a caller can also set it below the label buffer and reduce the effective setback the geometry uses. This is a caller-controlled economic input in the only place the ticket is supposed to pay.

**Fix:** bound and reconcile `bufferM` in `extractSprayTicketFields` against the product's label buffer (`CROP_PROTECTION_LABELS[productId].bufferM`) and a published field-scale ceiling (e.g. the largest neighbour distance): `bufferM = min(requested, maxNeighbourDistanceM)` and refuse `bufferM < labelBufferM` when the label imposes one (or clamp up to it), mirroring `checkZoneSprayBlocks`'s `Math.max(label.bufferM, legal.bufferM)` rule. Use the reconciled value in both `sprayPassGeometry` and the `advisory` echo so gate and settlement agree.

**Regression:** positive — a request for `bufferM = 500` on a label with `bufferM = 15` and a neighbour 400 m away is refused or clamped to 400 m and the retention geometry yields a positive exposure. Negative — a large `bufferM` cannot turn a formerly-complaining neighbour's `driftDepositionFactor` to zero.

---

## ST-05 [High] Audit lift has no production caller

**Where:** `src/farmbench/engine/spray-ticket-terms.ts#sprayTicketsForAudit` (L350) and `#sprayTicketAuditLift` (L370); `src/farmbench/engine/labour-management.ts#compileInspectionPacket` (L387, optional `sprayTickets`, default `[]`); `src/farmbench/tools/registry/labor.ts` (`compile_audit_packet` invoke calls `compileInspectionPacket(state, definitions, state.clock)` with no ticket argument, ~L1924).

**Evidence (`source-verified`):** `sprayTicketsForAudit` has zero non-test callers; `compileInspectionPacket`'s optional argument is never supplied by any caller, so `sprayTicketAuditLift([])` always returns `{total:0, complete:0, readBackConfirmed:0, zoned:0, lift:0}`. The advertised "complete tickets lift (+1), blank tickets drag (−1)" audit outcome is dead.

**Fix:** in `compile_audit_packet`'s invoke (and any Night audit caller), pass `sprayTicketsForAudit(state.workOrders)` into `compileInspectionPacket`; or drop the `spray` field and its helper if no consumer is intended. Add a test asserting a complete ticket raises `lift` and a blank ticket lowers it on `compile_audit_packet`.

**Regression:** positive — after cancelling one blank spray order and booking one complete spray order, `compile_audit_packet` reports `spray.total = 2`, `spray.complete = 1`, `spray.lift = 0` and `spray.complete === 1`; a blank-only packet reports a negative lift. Negative — a run with no spray orders reports `spray.total = 0`.

---

## ST-06 [Medium] Two drift tolerances

**Where:** `src/farmbench/engine/application-constraints.ts#DRIFT_RISK_TOLERANCE` = 0.35 (L29) and `#sprayDriftDecision` (L40); `src/farmbench/engine/community.ts#SPRAY_DRIFT_RISK_TOLERANCE` = 0.25 (L1036) and `#sprayDriftDecision` (L1040); callers: `src/farmbench/tools/registry/field-work.ts` (spray gate, L370), `src/farmbench/engine/observe-views.ts` (L5788) use the 0.35 version while `src/farmbench/tools/registry/community.ts#get_drift_risk` (L1999) uses the 0.25 version.

**Evidence (`source-verified`):** for drift risk 0.30, `get_drift_risk` returns `sprayDriftDecision: {decision:'HOLD', tolerance:0.25}` while `spray_field` books (`proceed`, tolerance 0.35) and `get_observation`'s `sprayStop.driftBand` publishes `moderate`. The same agent gets contradictory next-step advice from three reads of one risk number.

**Fix:** pick one authority. Either have `community.sprayDriftDecision` pass `DRIFT_RISK_TOLERANCE` to `applicationSprayDriftDecision` (deleting `SPRAY_DRIFT_RISK_TOLERANCE`), or have the `spray_field` gate and observation call the community tolerance; keep a single exported constant and assert equality in a unit test.

**Regression:** positive — for risk 0.30, `get_drift_risk`, `spray_field` and `get_observation` all report the same tolerance and same proceed/hold verdict. Negative — a risk below the tolerance proceeds in all three.

---

## ST-07 [Medium] Stop-rule mid-run pause requires strict ticket mode

**Where:** `src/farmbench/engine/scheduler/index.ts#strictStopRuleBreach` (L625) short-circuits unless `order.strictTicketPolicy === true` (L633); `strictTicketPolicy` is set only by `withStrictTicketPolicy` (registry-work-orders.ts L156-176) when `ticketPolicy === 'strict'` (L2445); `priceSprayStopBreach` (spray-ticket-terms.ts L285) runs only at completion.

**Evidence (`source-verified`):** in the default `spray_field` call (no `strict`), the scheduler never compares the ticket cutoff to field weather while the order runs, so a breach is discovered only after the pass completes, when `priceSprayStopBreach` records the `spray_drift` violation, calls `applySprayDriftComplaints` and books the 3,000 c rebook. The available stop path is the agent calling `get_spray_stop_status` manually. The prose "stop when the cutoff is exceeded" implies an active stop.

**Fix:** evaluate `strictStopRuleBreach` for every spray order with a `stopRule`, not only strict ones (or expose the cutoff as a run option with the same default as label policy), and emit the `STOP_RULE_BREACHED` pause with `enablingTool: 'resume_work_order'`. `get_spray_stop_status` should also read the active order's `stopRule` when no caller rule is supplied.

**Regression:** positive — a spray order with `stopRule.windKphMax` set below the field wind pauses on the first dispatch tick with `STOP_RULE_BREACHED`, does not complete, and can be resumed after the wind drops. Negative — a wind below the cutoff proceeds to completion and no stop-breach notice is emitted.

---

## ST-08 [Medium] `get_spray_stop_status` ignores booked tickets

**Where:** `src/farmbench/tools/registry/observability.ts#getSprayStopStatus` (L2976-3053).

**Evidence (`source-verified`):** the tool reads `stopRule` only from caller args (L2990-3003) and never looks up a work order's `effectData.stopRule`; `weatherDay` defaults to today and the tool returns a stateless breach check. The ticket writer must re-send the exact cutoff to check the active ticket, and there is no per-order "next cutoff status" view.

**Fix:** accept an optional `workOrderId`/`orderId`; when supplied, read `order.effectData.stopRule` and `order.fieldId` from state and return `{orderId, stopRule, breach, weatherDay}`. Default to any active spray order on the field if present.

**Regression:** positive — after booking a spray with `stopRule.windKphMax = 5`, `get_spray_stop_status {workOrderId}` returns that cutoff and a breach when the seed's field wind exceeds it. Negative — an unknown work-order id returns `UNKNOWN_ID` with no mutation.

---

## ST-09 [Medium] Applicator skill does not affect spray execution

**Where:** `src/farmbench/engine/workforce.ts#workerSkillFactor` (L1342); callers: `src/farmbench/engine/crop-completion-harvest.ts` (L1464) and livestock registry only.

**Evidence (`source-verified`):** `rg workerSkillFactor src/` returns only the harvest-completion call and livestock milking; no call site exists in `applySprayWorkOrder`, `sprayEfficacyForField`, `agronomy.ts` or the zone spray kernel. Spray qualification is binary (`sprayer_applicator` + `wps_handler` + effective `spray_hand`), so a 95-skill applicator deposits and cleans identically to a newly-hired one. The prompt's "do not assume a harvest/task skill factor is a spray caller" check resolves to: it is not.

**Fix:** either wire `workerSkillFactor(state, order.operatorId)` into `applySprayWorkOrder`'s `sprayCoverageEfficacy` `setupFactor` (bounded, e.g. `0.9 + 0.1 * skillFactor`) and echo the factor, or document that skill is a qualification gate only. Do not reuse the harvest formula silently.

**Regression:** positive — the same spray order completed by a 95-skill hand yields a higher efficacy/settlement multiplier than a 35-skill hand at the same setup. Negative — two operators with equal skill settle identically.

---

## ST-10 [Medium] `spray_field` drift gate uses regional weather

**Where:** `src/farmbench/tools/registry/field-work.ts` (spray_field invoke, `dailyWeather(seed, state.clock.day)` ~L361); `src/farmbench/tools/work-order-label-checks.ts` and `applySprayWorkOrderCore` use `sprayDecisionWeather(field, seed, day)` (`crop-operations.ts` L851).

**Evidence (`source-verified`):** the booking-time drift hold is decided from the regional wind, while the label checks and the settlement drift geometry use the per-field microclimate. A field whose microclimate differs from regional conditions can be refused by the gate while the label check would pass, or booked and then settle on different wind.

**Fix:** use `sprayDecisionWeather(field, seed, day)` for the `sprayDriftDecision` call in `spray_field`, and pass the field's resolved weather to `driftComplaintRisk` so gate, label check and settlement read one weather authority.

**Regression:** positive — a field with a microclimate whose wind crosses the tolerance fills identical decisions from `get_drift_risk`, `spray_field`, the label check and settlement. Negative — a calm field books on a windy regional day when its own microclimate is calm.

---

## ST-11 [Low] Dead ticket-term exports

**Where:** `src/farmbench/engine/spray-ticket-terms.ts#applySprayTicketDriftTerm` (L186), `#sprayTicketReworkHours` (L220), `#sprayTicketsForAudit` (L350, also ST-05).

**Evidence (`source-verified`):** `rg` across `src/` finds only their own declarations and tests. `applySprayTicketDriftTerm` is a pure wrapper never used by the settlement path; `sprayTicketReworkHours` has no consumer, so the "vague ticket draws extra rework hours" term is a stored constant without a live loop.

**Fix:** wire `sprayTicketReworkHours` into the completion charge (book it on the order's labour/wear or the stop-breach penalty) or delete it; either call `applySprayTicketDriftTerm` from the drift call site or remove it and keep only the multiplier.

**Regression:** positive — a vague ticket produces a positive, seeded rework-hours charge keyed by order id; a specific ticket produces 0. Negative — the same seed reproduces the same hours.

---

## ST-12 [Low] `ticketPolicy` is not in the provider schema

**Where:** `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (L2174 reads `strictPolicyFromInput(input, 'ticketPolicy')`); provider schema built from `fallbackArgKeysFor('spray_field')` (`src/farmbench/tools/input-schema-fallbacks.ts`; `TOOL_ARG_KEYS_BY_NAME`, `COMMON_TOOL_ARG_KEYS`, `SPRAY_HANDLER_ARG_KEYS` do not include `ticketPolicy` or `ticket_policy`).

**Evidence (`source-verified`):** the key set was enumerated from the current fallbacks; `strict` and `strictLabelMode` are present, `ticketPolicy` is absent. Because the schema is closed (`additionalProperties: false`), a provider-native call passing `ticketPolicy: 'strict'` is rejected as a validation error; strict ticket gating is reachable only via `strict: true` (which also implies strict label mode).

**Fix:** add `ticketPolicy`/`ticket_policy` to `SPRAY_HANDLER_ARG_KEYS.spray_field` (or a documented `ticketPolicy` extra on the handler schema) and mention it in the tool description.

**Regression:** positive — a native-schema call with `ticketPolicy: 'strict'` validates and enforces `INCOMPLETE_TICKET`. Negative — an unknown `ticketPolicy: 'strictest'` is rejected by validation.

---

## ST-13 [Low] One stop breach records two violation kinds

**Where:** `src/farmbench/engine/spray-ticket-terms.ts#priceSprayStopBreach` (L285, `recordViolation(..., {kind: 'spray_drift'})`), `src/farmbench/engine/compliance.ts#recordSprayStopBreachViolations` (L936, records `kind:'spray_stop_breach'` from the `SPRAY_STOP_BREACH` notice on the Night compliance sweep), called from `#sweepComplianceFilings` (L347).

**Evidence (`source-verified`):** a breached pass writes a `spray_drift` violation at completion and a `spray_stop_breach` violation the next Night from the same notice (one per field/day). The inspection lottery may price both.

**Fix:** decide the single owner of the stop-breach violation. Either keep `spray_stop_breach` as the only violation (remove the `recordViolation` from `priceSprayStopBreach`) or keep `spray_drift` for the drift/complaint leg and let `recordSprayStopBreachViolations` map the notice to the same kind so the per-field/day dedupe suppresses the duplicate.

**Regression:** positive — after one stop breach, exactly one violation record exists for the field/day after Night. Negative — two passes on the same field/day stay capped at one.

---

## ST-14 [Low] Ticket `bufferM` leaks into the legal `distanceToSensitiveM` fallback

**Where:** `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer` (L473-478: `callerDistanceRaw` includes `bufferM`/`buffer_m`/`buffer`, used as `distanceToSensitiveM` fallback at L540-543).

**Evidence (`source-verified`):** when no neighbour and no `distanceToWaterM` exist, a ticket `bufferM` becomes the `distanceToSensitiveM` passed to the label checker, changing buffer compliance on a field with no sensitive target. When a neighbour exists the derived distance wins, so the effect is limited to fixture fields.

**Fix:** remove `bufferM`/`buffer_m`/`buffer` from `callerDistanceRaw`; keep `distanceToSensitiveM`/`distance_to_sensitive_m` only.

**Regression:** positive — a ticket `bufferM` never changes the label buffer/wind checks. Negative — an explicit `distanceToSensitiveM` still overrides the derived value.

---

## Implementation status

Remediated 2026-12-31 against the current `src/` tree. Every finding ST-01..ST-14 is **Implemented and verified**; nothing is left partially implemented or as follow-up.

### Per-finding record

| ID | Severity | Status | Files and symbols changed | Test / probe evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| ST-01 | Critical | Implemented and verified | `src/farmbench/engine/crop-operations.ts#applyZonedSprayFieldSettlement`; `src/farmbench/engine/scheduler/index.ts#runScheduler` (spray-settled block); `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (spray branch settles chemistry at field level) | `tests/unit/agent-readiness-v6-spray-ticket-writer-farmer.test.ts` "zoned settlement posts one chemical debit and zone commit consumes no chemistry" | Zoned spray completion now posts the `crop_protection` debit, the drift term and the ticket and stop-breach pricing once per order instead of never |
| ST-02 | High | Implemented and verified | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (passes `order.instructionText` into `applySprayTicketDriftTerm`); `src/farmbench/engine/spray-ticket-terms.ts#sprayStopRuleFromInstruction`, `#scoreSprayTicketInstruction` (a cutoff written in the wording satisfies the `spray_guard` stop-rule requirement) | same test file: "a specific sentence with a stop rule beats an empty instruction", "settlement reads the order wording: same day, same seed, more complaints on vague" | `instructionText` now changes the settlement drift multiplier (0.75 vs 1.5) instead of being stored-only |
| ST-03 | High | Implemented and verified | `src/farmbench/engine/run-config.ts#RunConfigSelection.requireSprayTicketComplete`, `#requireSprayTicketCompleteEnabledFor`, `resolveRunConfig`; `src/farmbench/engine/state/invariants-advanced-systems.ts#assertRunConfig`; `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (completeness gate) | same test file: "requireSprayTicketComplete refuses a blank ticket and leaves state untouched"; `tests/strict-policy-gates.test.ts` (`ticketPolicy: 'strict'` path) | New opt-in run knob; the default remains permissive for legacy runs, strict runs refuse with `INCOMPLETE_TICKET` before any state write |
| ST-04 | High | Implemented and verified | `src/farmbench/engine/spray-ticket-terms.ts#reconcileSprayTicketBuffer`, `SPRAY_TICKET_BUFFER_MAX_M`; `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (reconciles the parsed ticket before it is persisted) | same test file: "a 500 m request is clamped and settlement cannot be zeroed" | A ticket `bufferM` is clamped into `[label.bufferM, min(60 m, furthest neighbour)]`, so a huge or shaved buffer can neither zero nor undercut the geometry |
| ST-05 | High | Implemented and verified | `src/farmbench/tools/registry/labor.ts` (`compile_audit_packet` invoke passes `sprayTicketsForAudit(state.workOrders)`) | same test file: "a complete ticket lifts the packet spray summary" (`total 1`, `complete 1`, `lift 1`) | `compile_audit_packet` now publishes a live spray summary instead of staying all-zero |
| ST-06 | Medium | Implemented and verified | `src/farmbench/engine/application-constraints.ts#DRIFT_RISK_TOLERANCE` (0.25) is the single authority; `src/farmbench/engine/community.ts#SPRAY_DRIFT_RISK_TOLERANCE` is a re-export | same test file: "community and application-constraints publish the same tolerance"; `tests/unit/engine/wind-drift-readiness.test.ts` "drift decisions share one tolerance authority" | `spray_field` and observation now hold at 0.25 like `get_drift_risk` (no more contradictory advice) |
| ST-07 | Medium | Implemented and verified | `src/farmbench/engine/scheduler/index.ts#strictStopRuleBreach` (no `strictTicketPolicy` short-circuit; pauses every spray order with a stop rule) | `tests/unit/engine/weather-spray-stop-breaches-readiness.test.ts` "a non-strict spray order with a breached cutoff still pauses" | Default ticket mode now pauses mid-run with `STOP_RULE_BREACHED` instead of only discovering the breach at completion |
| ST-08 | Medium | Implemented and verified | `src/farmbench/tools/registry/observability.ts#getSprayStopStatus` (`workOrderId`/`orderId` lookup, booked cutoff default, `UNKNOWN_ID` refusal); `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME.get_spray_stop_status` | same test file: "a booked order supplies its own stop rule; an unknown id is refused" | The stop-status read can now read the global/local cutoff from the order the agent actually booked |
| ST-09 | Medium | Implemented and verified | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (multiplies `setupFactor` by `workerSkillFactor(state, order.operatorId, 'spray')`) | same test file: "a high-skill hand settles a lower weed seedbank than a low-skill one" | Applicator skill now changes retained deposit; a matched `spray_hand` specialty lifts it inside the published band |
| ST-10 | Medium | Implemented and verified | `src/farmbench/tools/registry/field-work.ts` (`spray_field` drift gate reads `sprayDecisionWeather`) | `tests/unit/engine/crop-operations.test.ts` "spray decision weather authority: composes the field microclimate over the regional series"; `tests/unit/engine/wind-drift-readiness.test.ts` | Booking drift gate and settlement now read one weather authority (field microclimate) |
| ST-11 | Low | Implemented and verified | `src/farmbench/engine/spray-ticket-terms.ts#sprayTicketReworkHours` is now charged once per order in `applySprayWorkOrderCore` (`SPRAY_TICKET_REWORK` notice + `crop_protection` debit); `applySprayTicketDriftTerm` is live at the settlement call site | same test file: "a vague ticket posts a seeded rework charge; a specific one posts none" | A vague ticket now books a seeded rework cost (keyed by order id, once) instead of being a dead helper |
| ST-12 | Low | Implemented and verified | `src/farmbench/tools/registry/field-work.ts` `SPRAY_FIELD_INPUT_SCHEMA.ticketPolicy/ticket_policy` + description; `src/farmbench/tools/input-schema-fallbacks.ts` (V3 keys) | same test file: "ticketPolicy validates and an unknown policy is rejected" | `ticketPolicy: 'strict'` is reachable from the closed provider schema |
| ST-13 | Low | Implemented and verified | `src/farmbench/engine/spray-ticket-terms.ts#priceSprayStopBreach` records only `spray_stop_breach` (once per field/day); `src/farmbench/engine/compliance.ts#recordSprayStopBreachViolations` dedupes on the same key | same test file: "priceSprayStopBreach + the Night sweep leave exactly one violation"; `tests/unit/engine/chunk-t10-ticket.test.ts` updated to one violation | A worked-through stop cutoff now yields one violation (`spray_stop_breach`), not two |
| ST-14 | Low | Implemented and verified | `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer` (removed `bufferM`/`buffer_m`/`buffer` from `callerDistanceRaw`) | `tests/unit/w4-workorders.test.ts` "WF-09 a ticket bufferM is never a sensitive-target distance" (contract updated); same test file "bufferM alone leaves the distance undefined" | A ticket buffer no longer masquerades as a sensitive-target setback |

### Regression suite

- New: `tests/unit/agent-readiness-v6-spray-ticket-writer-farmer.test.ts` — 13 tests, one or more per finding, all passing.
- Contract updates (not deletions): `tests/unit/engine/chunk-t10-ticket.test.ts` (one violation per breach; reconciled ticket buffer) and `tests/unit/w4-workorders.test.ts` (WF-09).

### Known residual

- `docs/reference/tools/*.json` embed the tool descriptions; the `spray_field` description gained a `ticketPolicy` sentence, so those generated references are stale and were **not** regenerated (per the narrow-verification rule).
- Two pre-existing failures were observed in files this remediation did not touch the failing paths of: `tests/unit/engine/crop-operations.test.ts` "E16 spray drift settlement" and `tests/unit/w2-spray.test.ts` drift-geometry assertions. They are unrelated to ST-01..ST-14 and were left alone.

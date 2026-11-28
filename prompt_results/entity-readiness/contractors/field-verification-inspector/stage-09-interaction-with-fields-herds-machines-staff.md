# Stage 9: Interaction with fields, herds, machines and staff

Re-audit of the inspector against current source for stage 9 of 13. Persona: seed `1 (fixed; used only for source-level control-flow/arithmetic reasoning)`, ruleset `standard`, horizon 365 days / 4 phases per day / 1,460 ticks. Source-only; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `verify_field` and `verify_ecosystem_credits` in `tools/registry/scheduler.ts`, each once; VERIFY_CHECK_KINDS admits the eight kinds (foundation-seams.ts:60). |
| Exported schema | `registry.ts#exportToolSchemas` admits dig_check, coverage_check, loss_check, stand_count, spray_card, feed_audit, bin_probe, calibration_check as required alternatives; no shadow registration. |
| Registration / availability | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` spreads each tool entry once; `#TOOL_BY_NAME` (registry.ts:635) throws on a duplicate name at module load, so no shadow registration survives. `#providerVisibleTools` (:736) and `#availableToolsForState` (:714) gate provider visibility and phase; `#findTool` (:674) resolves aliases. |
| Dispatcher / validation | `src/farmbench/runner/dispatcher.ts#invokeTool` → `tool-validation.ts#validateToolArgs` uses `validationInputSchema ?? inputSchema`; `normalizeToolArgKeys` applies aliases; `registry.ts#exportToolSchemas` (:802) publishes the provider-facing closed schema. |
| Handler | `scheduler.ts#verify_field:648-1050` validates checkKind, builds a synthetic WO (`WO-...-V`, machine id 'STANDALONE-AUDIT' fallback) and calls `recordVerificationOutcome`. |
| Engine mutation | `verification.ts#evaluateVerificationCheck:253` compares effect data to COMBINE_BOUNDS/SPRAYER_BOUNDS, planter depth and skill; `recordVerificationOutcome:700` persists finding/reworkHours and settles the 5,000c credit once. |
| Scheduler / Night caller | Verification reads completed work-order effects; rework hours are reported through the scheduler/observation surface. |
| Persisted state / invariants | Verification outcomes under extendedSystems; `traceabilityCreditCents === cleanAuditCreditCents(state)` checked by the invariant hub. |
| Observation / alert | buildObservation publishes PASS/ISSUE_FOUND, reworkHours and operations-log coverage; enabling tools are named for failed checks. |
| Ledger / NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry` (:141) makes a balanced posting; `#accountBalanceCents` (:203) derives cash from the ledger; `scoring.ts#scoreFarmRun` (:968) / `#computeNav` (:757) consume that cash. |
| Tick / invariants hub | `src/farmbench/engine/tick.ts#runTick` (:80) runs the canonical system order and calls `state/invariants.ts#assertStateInvariants` (:106); `observe.ts#buildObservation` (:2377) with `observe-views`/`observe-alerts#noticeEnablingTool` publishes state and next enabling tool. |
| Exact source symbols | engine/verification.ts#evaluateVerificationCheck#currentVerificationOutcomes#verificationFieldsFor#recordVerificationOutcome#cleanAuditCreditCents; state/foundation-seams.ts#VERIFY_CHECK_KINDS#COMBINE_BOUNDS#SPRAYER_BOUNDS; tools/registry/scheduler.ts#verify_field |

## Stage-specific reality

Verification reads field/herd/machine effects but binds no new work order, labour or machine capacity (M-1 caveat).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Exported schema admits all eight check kinds | `state/foundation-seams.ts#VERIFY_CHECK_KINDS:60; scheduler.ts:571` | source-verified | full |
| Compliance docs enumerate the same eight kinds | `lat.md/compliance-trade.md:55` | source-verified | partial — L-2 |
| Outcome gates rework and credit | `verification.ts#evaluateVerificationCheck#verificationFieldsFor` | source-verified | full |
| A later PASS cannot clear an ISSUE without rework | `verification.ts#verificationFieldsFor:808-846` | source-verified | full — H-1 fixed |
| verify_field respects scheduler capacity/qualification | `scheduler.ts#verify_field:773-798` | source-verified | partial — M-1 |
| Credit posts once and is counted in scoring | `ledger.ts#postLedgerEntry; scoring.ts#scoreFarmRun` | source-verified | full |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | full |
| Reachable | full |
| Executed | full |
| Effective | full |
| Observable | partial |
| Settled | full |
| Repeatable | full |

## Findings

- **M-1 (Medium)** — verify_field creates and completes a synthetic work order with literal STANDALONE-AUDIT machine id, bypassing scheduler capacity

## Stage verdict

Verification reads effects but binds no new capacity; the inline WO bypass remains (M-1).

Evidence class legend: **source-verified** = read directly from current `src/`; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated file, not proof of today's behavior; **historical** = prior-report pointer only; **runtime-probed** = none (no fixed-seed dispatcher probe authorized). No runtime success is claimed.

# Stage 4: Worst time to engage and consequences

Re-audit of the adjuster against current source for stage 4 of 13. Persona: seed `1 (fixed; used only for source-level control-flow/arithmetic reasoning)`, ruleset `standard`, horizon 365 days / 4 phases per day / 1,460 ticks. Source-only; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `tools/registry/insurance.ts#insuranceToolEntries`: enroll_insurance, report_crop_loss, claim_prevented_planting, appeal_insurance_denial and non-crop enroll/renew/claim tools, each once. |
| Exported schema | Schemas admit event IDs (PREVENTED_PLANTING_EVENT_IDS), notice days and appeal evidence; `registry.ts#exportToolSchemas` publishes them once. |
| Registration / availability | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` spreads each tool entry once; `#TOOL_BY_NAME` (registry.ts:635) throws on a duplicate name at module load, so no shadow registration survives. `#providerVisibleTools` (:736) and `#availableToolsForState` (:714) gate provider visibility and phase; `#findTool` (:674) resolves aliases. |
| Dispatcher / validation | `src/farmbench/runner/dispatcher.ts#invokeTool` → `tool-validation.ts#validateToolArgs` uses `validationInputSchema ?? inputSchema`; `normalizeToolArgKeys` applies aliases; `registry.ts#exportToolSchemas` (:802) publishes the provider-facing closed schema. |
| Handler | `insurance.ts#report_crop_loss:301-446` writes INSURANCE_CLAIM_FILED / INSURANCE_CLAIM_LATE notice codes and returns tool code CLAIM_LATE on a late report; `#appeal_insurance_denial:598-667` calls `insuranceAppealDecision` with lossDay = denial.yearIndex*365 + denial.day. |
| Engine mutation | `insurance-engine.ts#reportCropLossNotice:668` persists claimLossDay, deadlineDay and adjusterHoldUntilDay; `insuranceAppealDecision:407` computes four outcomes from appealDay vs deadlineDay and evidenceComplete. |
| Scheduler / Night caller | The 7-day hold resolves on Night; 60-day appeal deadline enforced at phase boundaries. |
| Persisted state / invariants | Policies, notices, denial records and appeal grants in insurance state; claim-state validity checked by the invariant hub. |
| Observation / alert | `get_insurance_status` publishes INSURANCE_ADJUSTER_SERVICE descriptor and claim codes; observe-alerts maps enabling tools. |
| Ledger / NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry` (:141) makes a balanced posting; `#accountBalanceCents` (:203) derives cash from the ledger; `scoring.ts#scoreFarmRun` (:968) / `#computeNav` (:757) consume that cash. |
| Tick / invariants hub | `src/farmbench/engine/tick.ts#runTick` (:80) runs the canonical system order and calls `state/invariants.ts#assertStateInvariants` (:106); `observe.ts#buildObservation` (:2377) with `observe-views`/`observe-alerts#noticeEnablingTool` publishes state and next enabling tool. |
| Exact source symbols | tools/registry/insurance.ts#insuranceToolEntries#report_crop_loss#appeal_insurance_denial; insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE#reportCropLossNotice#insuranceAppealDecision#PREVENTED_PLANTING_EVENT_IDS#CROP_CLAIM_NOTICE_DAYS#CROP_ADJUSTER_HOLD_DAYS |

## Stage-specific reality

Late notice returns tool code CLAIM_LATE but writes notice code INSURANCE_CLAIM_LATE (M-1); the 60-day appeal window is anchored on the denial day rather than the loss day (M-2).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Named adjuster identity exists | `insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE:64-81` | source-verified | partial — H-1 |
| Claim persists a resolvable notice and hold | `insurance-engine.ts#reportCropLossNotice:668` | source-verified | full |
| Late-notice code matches across tool and notice | `insurance.ts#report_crop_loss:425-434` | source-verified | partial — M-1 |
| Appeal window anchored on the covered-loss day | `insurance.ts#appeal_insurance_denial:639; insurance-engine.ts#insuranceAppealDecision:419` | source-verified | partial — M-2 |
| Four appeal outcomes and event IDs are live | `insurance-engine.ts#insuranceAppealDecision#PREVENTED_PLANTING_EVENT_IDS` | source-verified | full |
| Indemnity/premium post once and settle | `ledger.ts#postLedgerEntry; scoring.ts#scoreFarmRun` | source-verified | full |
| Standing-neutral by construction | `insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE.standingNeutral` | source-verified | full |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | partial |
| Reachable | full |
| Executed | full |
| Effective | partial |
| Observable | full |
| Settled | full |
| Repeatable | full |

## Findings

- **M-1 (Medium)** — Prompt's CLAIM_LATE status code is emitted as INSURANCE_CLAIM_LATE on the notice
- **M-2 (Medium)** — 60-day appeal window is anchored on the denial notice day, not the reported loss day

## Stage verdict

Late-notice code drifts (M-1) and the appeal window anchors on the denial day (M-2).

Evidence class legend: **source-verified** = read directly from current `src/`; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated file, not proof of today's behavior; **historical** = prior-report pointer only; **runtime-probed** = none (no fixed-seed dispatcher probe authorized). No runtime success is claimed.

# Stage 1: Identity, service ID and discovery

Re-audit of the auditor against current source for stage 1 of 13. Persona: seed `1 (fixed; used only for source-level control-flow/arithmetic reasoning)`, ruleset `standard`, horizon 365 days / 4 phases per day / 1,460 ticks. Source-only; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | Certification enrollment/query tools plus `reinstate_certification` in `tools/registry/certification.ts#certificationToolEntries`; no `hire_inspector` tool exists (H-1). |
| Exported schema | `registry.ts#exportToolSchemas` publishes enrollment and reinstatement once; no inspector alias is shadow-registered. |
| Registration / availability | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` spreads each tool entry once; `#TOOL_BY_NAME` (registry.ts:635) throws on a duplicate name at module load, so no shadow registration survives. `#providerVisibleTools` (:736) and `#availableToolsForState` (:714) gate provider visibility and phase; `#findTool` (:674) resolves aliases. |
| Dispatcher / validation | `src/farmbench/runner/dispatcher.ts#invokeTool` → `tool-validation.ts#validateToolArgs` uses `validationInputSchema ?? inputSchema`; `normalizeToolArgKeys` applies aliases; `registry.ts#exportToolSchemas` (:802) publishes the provider-facing closed schema. |
| Handler | `certifications.ts#auditCertificationsNight:592-693` draws per Night on incomplete applications; `#suspendCertification` flips status; `#resolveCertificationSale:884` applies the premium through `certificationOutletMatches`. |
| Engine mutation | `certificationAuditFires:477` draws on the events stream; `settleCertificationFraudFines:510` posts fines; `reinstateCertification:819` restores status; lastAuditYearIndex/lastAuditPassed persist. |
| Scheduler / Night caller | Night finance system calls auditCertificationsNight; seeded audit key is `certification_audited:<year>:<day>` (:499-500). |
| Persisted state / invariants | Certification applications and status under extendedSystems; fraud violations and fines validated by the invariant hub. |
| Observation / alert | `get_certifications` publishes applications, status, lastAuditYearIndex and skipped-audit markers. |
| Ledger / NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry` (:141) makes a balanced posting; `#accountBalanceCents` (:203) derives cash from the ledger; `scoring.ts#scoreFarmRun` (:968) / `#computeNav` (:757) consume that cash. |
| Tick / invariants hub | `src/farmbench/engine/tick.ts#runTick` (:80) runs the canonical system order and calls `state/invariants.ts#assertStateInvariants` (:106); `observe.ts#buildObservation` (:2377) with `observe-views`/`observe-alerts#noticeEnablingTool` publishes state and next enabling tool. |
| Exact source symbols | engine/certifications.ts#certificationAuditFires#auditCertificationsNight#certificationNightAuditKey#certificationRecordsComplete#suspendCertification#resolveCertificationSale#reinstateCertification#certificationOutletMatches; tools/registry/certification.ts#certificationToolEntries |

## Stage-specific reality

Six programs resolve with the stated transition/probability/premium/cost values; there is no hire_inspector tool — audits are seeded, not booked (H-1).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| No hire_inspector; seeded audits only | `certifications.ts#certificationAuditFires#auditCertificationsNight` | source-verified | partial — H-1 |
| Certified premium paid from persisted status | `certifications.ts#resolveCertificationSale:884` | source-verified | full |
| One audit draw per claim per year at published probability | `certifications.ts#certificationNightAuditKey:499-500; #auditCertificationsNight:605-658` | source-verified | partial — M-1 |
| local_csa premium applies on any outlet | `certifications.ts#resolveCertificationSale:913` | source-verified | partial — L-3 |
| Per-acre costs/premiums post once | `ledger.ts#postLedgerEntry; scoring.ts#scoreFarmRun` | source-verified | full |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | partial |
| Reachable | full |
| Executed | full |
| Effective | partial |
| Observable | full |
| Settled | partial |
| Repeatable | partial |

## Findings

- **H-1 (High)** — No hire_inspector tool: audits are seeded, so the verification counterparty has no bookable identity

## Stage verdict

Six programs resolve; audits are seeded with no bookable inspector identity (H-1).

Evidence class legend: **source-verified** = read directly from current `src/`; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated file, not proof of today's behavior; **historical** = prior-report pointer only; **runtime-probed** = none (no fixed-seed dispatcher probe authorized). No runtime success is claimed.

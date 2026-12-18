# Stage 1 — Orientation

**Stage verdict: Partially functional.** All four orientation tools are registered once, provider-visible, phase `'*'`, and return state-derived truth. The material gap is WS-02: `get_safety_status` discloses incidents, PPE, heat, strain, required certifications and worker certification coverage, but not worker injuries, injury days or workers-comp claims, even though those exist in state and are emitted as Night notices.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Status |
|---|---|---|---|
| `get_safety_status` is registered once, order 56, phase `*`, observe domain | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (line 1446) | source-verified | pass |
| Registry rejects duplicate names at module load | `src/farmbench/tools/registry.ts#TOOL_BY_NAME` (line 908) | source-verified | pass |
| Provider visibility excludes placeholders/shadow entries | `src/farmbench/tools/registry.ts#providerVisibleTools` (line 968), `#isAgentAdmitted` (line 962) | source-verified | pass |
| Status reports incident count, PPE stock/factor, heat factor, strain exposures, enabling tool `buy_ppe`, cert list and worker coverage | `observe.ts#observeToolEntries` (lines 1456–1497) via `ppeStatus`, `heatInjuryFactor`, `workerStrainExposure` | source-verified | pass |
| Required certification list has exactly four ids and matches enforcement set | `src/farmbench/engine/safety.ts#SAFETY_CERTIFICATIONS` (line 62) | source-verified | pass |
| Live heat uses the seeded daily weather for the current run day | `observe.ts` line 1462 `weatherForRunDay`; `src/farmbench/engine/safety-system.ts#heatInjuryFactor` (line 73) | source-verified | pass |
| `get_labour_compliance_status` reports filings, deadlines, PPE allocation, hazard factor, unfiled markers and annual liability previews | `src/farmbench/tools/registry/compliance.ts#complianceToolEntries` (line 991) | source-verified | pass |
| `get_wellbeing_status` reports operator workload only (no injury/death modelling) | `observe.ts` line 1505; `src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload` | source-verified | pass (scope guardrail) |
| `get_bin_safety_status` discloses per-lot gates, oxygen source, harness/observer, dust/fire risk and enabling tool | `src/farmbench/tools/registry/infrastructure.ts#get_bin_safety_status` (line 508) | source-verified | pass |
| Worker injuries and comp claims are not returned by `get_safety_status`; its notice filter excludes `WORKER_INJURY`, `WORKER_ILLNESS`, `WORKER_COMP_CLAIM` | `observe.ts` lines 1488–1496 (filter list) | source-verified | **WS-02** |
| Injury/comp notices exist and are enabled on the alert surface (`WORKER_INJURY → hire_worker`) | `src/farmbench/engine/labor-system.ts` lines 846, 1054; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` (line 4509) | source-verified | partial mitigation |
| Observation truncation / bounded notice slice | `lat.md/tools.md` (notice slice caps; 8 alerts, 25 notices in `providers/prompt.ts#selectPromptAlerts`) | source-verified (doc) / committed-artifact | caveat only |

## Complete trace

**Public tool / action + schema.** `get_safety_status` (observe, `action: 'get_safety'`, phase `*`, read-only; generated provider schema keys in `src/farmbench/tools/input-schema-fallbacks.json#tools.get_safety_status` include `ppe`, `ppeStock`, `heatFactor`, `strainFactor`, plus identity/filter keys). `get_labour_compliance_status` (`get_labour_compliance_status`, `*`, JSON keys `['action']`). `get_wellbeing_status` (`get_wellbeing`, `*`). `get_bin_safety_status` (`get_bin_safety_status`, `*`, JSON keys `action`, `lotId`/`lot_id`, `structureId`).

**Registration and availability predicate.** `lat.md/tool-catalog.md` places `get_safety_status` at order 56 and confirms all four are phase `'*'`; `registry.ts#availableToolsForState` (line 1054) applies `isAgentAdmitted`, `available(state)`, `prerequisite` domains and phase lookup. None of the four carries a domain prerequisite, so a fresh `standard` opening exposes them in every interactive phase and reflection. Source-verified.

**Handler.** `observe.ts#observeToolEntries` line 1452 (safety) reads `state.safety.incidents`, `ppeStatus(state)`, `ppeHazardFactor` via `ppeStatus`, `weatherForRunDay(...).tMaxC`, `heatInjuryFactor`, `workerStrainExposure` per worker; line 1511 (wellbeing) calls `ownerStatusPayload`; `compliance.ts` line 997 reads `extendedSystems.labourCompliance` and `ppeStatus`/`ppeHazardFactor`; `infrastructure.ts` line 514 reads persisted `binEntrySafety`, live weather and `binSafetyStatus`/`binEntryAllowed`. No handler mutates state in this stage. Source-verified.

**Engine mutation.** None (read stage). Source-verified.

**Scheduler / Night caller.** The state these reads expose is written by the Night chain: `labor-system.ts#rollInjury` (line 245) sets `worker.injury` and emits `WORKER_INJURY` (line 846); line 1021 posts workers-comp claims and emits `WORKER_COMP_CLAIM` (line 1054); `advanceLabourComplianceNight` (line 556) updates filings/obligations. Source-verified.

**Persisted state and invariants.** `extendedSystems.labourCompliance.{filings,ppe,obligations}` (`labour-compliance.ts#LabourComplianceState` line 102), `state.safety.incidents`, `state.labour.workers[].injury`, `extendedSystems.binEntrySafety` (`bin-entry.ts#BinEntrySafetyState` line 26). Bounds: `invariants-extra.ts` lines 408–437 caps 30 filings / 12 PPE lines and validates ids/days/quantities; `engine/state/invariants.ts#assertStateInvariants` (line 127) calls `assertBinEntryState` (line 234). Source-verified.

**Observation / alert.** `noticeEnablingTool` maps `WORKER_INJURY` → `hire_worker` (`observe-alerts.ts` line 4509); `lat.md/tools.md` documents bounded, actionable-first notice slices and enabling-tool normalisation. `get_safety_status` itself exposes `enablingTool: 'buy_ppe'`. Source-verified.

**Ledger / NAV settlement.** Not applicable to reads; the underlying costs are posted in stages 3/6 and priced by `src/farmbench/engine/ledger.ts#postLedgerEntry` (line 150) and `src/farmbench/engine/scoring.ts#scoreFarmRun` (line 1291). Source-verified.

**Exact source symbols (index):** `tools/registry/observe.ts#observeToolEntries`; `tools/registry/compliance.ts#complianceToolEntries`; `tools/registry/infrastructure.ts#get_bin_safety_status`; `engine/safety.ts#SAFETY_CERTIFICATIONS`; `engine/safety-system.ts#heatInjuryFactor#workerStrainExposure`; `engine/labour-compliance.ts#ppeStatus#ppeHazardFactor`; `engine/labor-system.ts#rollInjury`; `engine/observe-alerts.ts#noticeEnablingTool`; `tools/registry.ts#TOOL_BY_NAME#providerVisibleTools#availableToolsForState`; `tools/input-schema-fallbacks.json#tools`.

## Evidence class statement

Everything above is **source-verified** static evidence. No dispatcher path was executed, so success of a provider call is **not re-probed**. Committed/provider prompt truncation caps are labelled **committed-artifact** where cited from `lat.md`; they cannot prove today's emission still fits the slice.

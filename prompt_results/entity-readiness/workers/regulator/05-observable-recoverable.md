# Stage 5 — Observable and recoverable

**Gate:** observations, status tools, alerts, deadlines and opportunities disclose state,
prerequisites and the next enabling tool; rejection codes are specific and non-destructive;
retry and recovery paths work.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Standing view published in observation | `observe-views.ts:6055` `regulatorStanding: regulatorStandingView(state)`; `observe.ts:2867–2874, 4584–4586` | source-verified |
| Standing view fields | `reputation.ts#regulatorStandingView` (492–515): `id`, `score`, `band`, `filings`, `openViolations`, `nextEnablingTool` | source-verified |
| Band is state-derived, not caller label | `reputationBand(record.score)` at `reputation.ts:510`; `get_reputation` similarly at `community.ts:473` | source-verified |
| Next-enabling-tool hint | `reputation.ts:513`: `openViolations > 0 ? 'file_report' : 'get_reputation'` | source-verified |
| `get_reputation` is read-only | `registry.ts#isReadTool` (330–335) matches `get_reputation`; handler returns `state` unchanged (community.ts 449–483) | source-verified |
| No tool clears an open violation | grep of `tools/` for `inspect_violation`/violation-inspection handlers: none; `ComplianceViolation.inspected` written only by `compliance-night.ts#inspectionLotteryNight:93` | source-verified |
| `complianceRequirements` inspection hint | `compliance.ts:960–970` produces `enablingTool: 'get_notices'` (read-only) for `inspection:<kind>` rows | source-verified |
| Filing-miss requirements hint | `compliance.ts:950–957` `enablingTool: 'file_report'` — correct for unfiled filings | source-verified |
| Bad `report_type` rejection | Unknown type falls to `compliance.ts:645–653` → `code: 'OK'`, `penaltyCents: 0`, unchanged state — **not a specific rejection** | source-verified |
| Missing counterparty key | `getCounterpartyReputation` (reputation.ts 136–147) returns `defaultCounterpartyReputation()` (score 50); `get_reputation` returns `OK` with neutral record — non-destructive | source-verified |
| Out-of-range standing | `clampScore` (reputation.ts 529–535) clamps writes and `reputationBand` (94) clamps reads; `assertReputation` rejects persisted out-of-range scores — safe | source-verified |
| Blacklist gate and enabling tool | `buyer-standing.ts#buyerStandingBlock` (222–235) returns `BUYER_SUSPENDED` with `appeal_contract_default` (list) or `get_market_standing` (band) | source-verified |
| Revealed regulator hint not validated | `regulatorStandingView.nextEnablingTool` is a raw literal; unlike `noticeEnablingTool` (observe-views.ts:5186) / `validateRegisteredToolReference` (4569), it is not passed through enabling-tool integrity | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_reputation`, `get_nmp_status`, `get_notices`, `file_report`,
  observation `regulatorStanding`; no `inspect_violation` tool exists.
- **Registration and availability predicate:** `get_reputation` phase `'*'`; `get_nmp_status`
  phase `'*'`; `file_report` phase `M/A/E`; all provider-visible, no placeholder.
- **Handler:** `community.ts#get_reputation.invoke`; `compliance.ts#get_nmp_status.invoke`
  (returns `requirements: complianceRequirements(state)` at 749); `compliance.ts#file_report.invoke`.
- **Engine mutation:** none on the observation path. Recovery would require a regulator-positive
  write or a violation-inspection tool; neither exists (REG-01, REG-02).
- **Scheduler/Night caller:** open violations are cleared only by the seeded Night lottery
  (`compliance-night.ts:43–55, 93`), which the agent cannot trigger or forecast precisely.
- **Persisted state and invariants:** `state.extendedSystems.compliance.violations[].inspected`,
  `state.reputation.counterparties.regulator`; invariants validate score but not the semantic
  correctness of `nextEnablingTool`.
- **Observation/alert:** `regulatorStanding` publishes `score`, `band`, `filings`,
  `openViolations`, `nextEnablingTool`; `NOTICE-INSPECTION-*` and `NOTICE-COMPLIANCE-*` notices
  disclose fines/penalties after settlement.
- **Ledger/NAV settlement:** n/a to observation; see 06.
- **Exact source symbols:** `regulatorStandingView`, `complianceRequirements`,
  `noticeEnablingTool`, `getCounterpartyReputation`, `clampScore`, `buyerStandingBlock`,
  `inspectionLotteryNight`.

## Assessment

**Fail.** State disclosure is good (score/band/filings/openViolations are published and
state-derived; missing keys and out-of-range scores fail safe), but recovery guidance is not:
1. **REG-01 (High):** the next-enabling-tool hint is wrong. `file_report` files paperwork and
   cannot clear an open violation; `get_reputation` is read-only. `complianceRequirements` points
   inspection rows at `get_notices`, also read-only. There is no public tool that produces an
   inspection; the only clearance is a seeded Night draw. An agent following the hint cannot
   recover and may repeatedly re-file with no effect.
2. **REG-02 (High):** no positive standing write exists, so an agent cannot recover reputation
   after a hit; the band stays depressed for the rest of the run.
3. **REG-04 (High):** an unknown `report_type` is a silent `OK` with no mutation — the opposite
   of a specific, recoverable rejection.
4. **REG-05 (Medium):** the `filings` count under-reports named-requirement filings, so the
   standing view can show `filings: 0` after a successful `file_report` acreage filing.

## Resolved since prior audit

- `regulatorStandingView` is live at `observe-views.ts:6055` (prompt cited 6030; line drift only)
  and is published by `buildObservation` — verified. The finding here is about the *content* of
  its hint (REG-01), not its existence.

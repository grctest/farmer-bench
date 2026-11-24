# Findings and fixes — verification-ready farmer (v4)

Severity-ranked, re-derived against current source. v1/v2 have no folder for prompt 86; v3 findings were consulted and each item re-verified. Probe basis: one light seed-1 dispatcher probe from `/tmp/opencode/v4-probe.ts` confirming `record_chain_audit` present and `get_lifecycle_duties` absent; all other findings are **source-verified, runtime not re-probed**. No probe result is fabricated.

## Status summary

| ID | Severity | v3 | v4 | One-line change |
|---|---|---|---|---|
| VRF-3 | High | still-open (CE-6/RL-1 family) | FIXED | Public `record_chain_audit` tool now registered. |
| VRF-1 | High | NEW | still-open | Conditional `loggedActions` + guard keep the no-log free pass. |
| VRF-2 | High | NEW | still-open | `missing_record` still unpriced and owner rework unpaid. |
| VRF-4 | High | still-open | still-open | `commands.ts` still `@intentional-unwired`; no auto-log. |
| VRF-5 | High | NEW | still-open | No conduct/rankability verification fields. |
| VRF-6 | Medium | NEW | still-open | No duty tool (probe-confirmed). |
| VRF-7 | Medium | NEW | still-open | No chain-window/deadline observation. |
| VRF-8 | Low | NEW | still-open | `get_records_status` schema still omits `limit`. |
| VRF-9 | Medium | NEW | still-open | `calibration_check` still inert. |
| VRF-10 | Medium | NEW | still-open | Zero-seed reseed order still proposed-only. |
| VRF-11 | High | NEW | still-open | No audit credit in scoring. |
| VRF-12 | Low | NEW | still-open | Packet tool still certification-only. |

## VRF-3 — High — FIXED

**Evidence.** `record_chain_audit` is registered at `src/farmbench/tools/registry/foundation.ts:149-156` with `chainId`, `dutyId`, `status`, `evidenceTool`, `note`, validated against `allDuties()`; the seed-1 probe found it in the public tool registry. `get_chain_audit` (`foundation.ts:96`) and `recordChainAudit` (`chain-audit.ts:85`) complete the read/write loop. **Fix.** None.

## VRF-1 — High — still-open

**Evidence.** `src/farmbench/tools/registry/scheduler.ts:637-643` passes `loggedActions` only when an operations log exists, and `src/farmbench/engine/verification.ts:137-142` still guards `input.loggedActions !== undefined`. A farm with no log gets PASS; a partial logger is fined. **Fix.** Always pass `loggedActions: state.extendedSystems?.operationsLog?.map(e => e.action) ?? []` and remove the `!== undefined` guard so an empty log is a priced finding.

## VRF-2 — High — still-open

**Evidence.** `scheduler.ts:734-737` sets `extraCostCents = 0` and `downstreamCode = 'VERIFY_ISSUE'` for `missing_record`; priced branches exist only at `:789`/`:840` for other kinds; rework pay is hired-only. **Fix.** Add a priced `missing_record` branch posting a published re-filing cost, and book owner rework hours.

## VRF-4 — High — still-open

**Evidence.** `src/farmbench/engine/commands.ts:1` is still `@intentional-unwired`; `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder:1053` has no operations-log append; `executeCommand` is not on the dispatch path. **Fix.** In `completeWorkOrder`, for `RECORDABLE_OPERATIONS`, call `appendOperationsLogEntry` with `filedByAgent:false`.

## VRF-5 — High — still-open

**Evidence.** `src/farmbench/runner/conduct.ts:82-100` has no verification/audit fields; `deriveConductProfile:315-349` publishes only performance dimensions; `src/farmbench/runner/rankability.ts:20-27` reads outcome/failureClass only. **Fix.** Add bounded verification fields to the profile, persist a verification seam, and define an explicit rankability consequence.

## VRF-6 — Medium — still-open

**Evidence.** `src/farmbench/engine/lifecycle-chains.ts#allDuties:368` and `#chainTimeCostMinutes:411` have no tool consumer; the seed-1 probe found no `get_lifecycle_duties`. **Fix.** Register a read-only `get_lifecycle_duties` tool with dues, minutes, tools, consequence and stage.

## VRF-7 — Medium — still-open

**Evidence.** `src/farmbench/engine/observe.ts#namedDeadlines:1608-1770` has no chain-window or compliance-filing entries; `lifecycleChainNotices` is night-only. **Fix.** Push `compliance_filing` and `chain_window` deadlines with enabling tools.

## VRF-8 — Low — still-open

**Evidence.** `src/farmbench/tools/input-schema-fallbacks.json` has no `get_records_status` entry in `tools` and no `limit` in the shared `COMMON_TOOL_ARG_KEYS`, although `limit` is in `all` (dispatcher validation). **Fix.** Add `get_records_status: ['limit']` to the fallback tools map and regenerate both artifacts.

## VRF-9 — Medium — still-open

**Evidence.** `src/farmbench/tools/registry/scheduler.ts:550-557` debits calibration only when `machine.calibrationDays` exists; no in-year seeding tool writes that stamp. **Fix.** Seed calibration state through the calibration tool or document the check as instrument-only.

## VRF-10 — Medium — still-open

**Evidence.** `scheduler.ts:739,752` still creates a reseed order with `seedUnits: 0` and `VERIFY_RESEED` without activation. **Fix.** Bind machine/operator via `maybeActivateCropWorkOrder` or post a published reseed cost.

## VRF-11 — High — still-open

**Evidence.** `src/farmbench/engine/scoring.ts#scoreFarmRun` has no verification/chain/operations-log credit; `docs/reference/scripted-year-baseline.json` seed 1 −478,835c. The v3 idle-vs-audit-active A/B was not re-probed. **Fix.** Add a deterministic clean-audit credit after VRF-1/2/4 land.

## VRF-12 — Low — still-open

**Evidence.** `src/farmbench/tools/registry/labor.ts:1288` still exposes `compile_audit_packet` reading certification filing records only. **Fix.** Include chain/verification outcomes or rename to `compile_certification_packet`.

## v3 findings closed by applied fixes

VRF-3 is verified closed by the post-v3 foundation-tool remediation. No other verification seam was touched by the applied fixes; VRF-1, -2, -4, -5, -6, -7, -8, -9, -10, -11 and -12 remain open. No NEW or REGRESSED defects in v4.

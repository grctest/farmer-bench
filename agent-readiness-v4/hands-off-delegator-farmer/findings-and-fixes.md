# Findings and fixes — hands-off delegator farmer (v4)

Severity-ranked, re-derived against current source. v1/v2 have no folder for prompt 88; the v2 `large-crew-multi-foreman-farmer` findings and their v3 statuses were consulted as reference, and each v3 item was re-verified. No runtime probe was rerun: every finding is **source-verified, runtime not re-probed**. No probe result is fabricated.

## Status summary

| ID | Severity | v3 | v4 | One-line change |
|---|---|---|---|---|
| HD-1 | Medium | NEW (v2 CF-9 residual) | FIXED | Review metric now separates manager vs auto review. |
| HD-5 | Low | NEW (doc drift) | FIXED | Owner-capability dispatch block implemented. |
| HD-2 | Medium | NEW | still-open | No delegation/autonomy readout in observation. |
| HD-3 | Medium | NEW | still-open | Coaching eligibility counters still invisible. |
| HD-4 | Low | NEW | still-open | Wrong enabling tool on `FOREMAN_NOT_AUTHORISED`. |
| HD-6 | Info | still-open | PARTIAL | Seeds 2/3 profitable; no delegation-only reference. |

## HD-1 — Medium — FIXED

**Evidence.** `delegationQuality` (`src/farmbench/engine/worker-performance.ts:52-72`) now scores `reviewSource === 'auto' ? 0.6 : 1` for `reviewed_ok`, 0.3 for failed/refused, 0.6 for done/verified, and returns neutral 0.5 with no tasks. `reviewSource` is written at `src/farmbench/engine/delegation.ts:221` (manager) and `:273` (auto). The blind-trust score of 100 and one-failure score of 0 are gone. **Fix.** None.

## HD-5 — Low — FIXED

**Evidence.** `OWNER_CAPABILITY_TOOLS` exists at `src/farmbench/engine/owner-exposure.ts:137-143` and `requiredOwnerCapability` (`:164-166`) is used in `src/farmbench/runner/dispatcher.ts:1041-1074`, which rejects blocked tools with `OWNER_CAPABILITY_BLOCKED` and alternatives. **Fix.** None.

## HD-2 — Medium — still-open

**Evidence.** `src/farmbench/engine/observe.ts` has no `delegationQuality`/`reviewThreshold`/`autoVerify` field; `set_autonomy_policy` is write-only. **Fix.** Add an `autonomy` object to `CrewReadinessObservation` (`:236`) sourced from `state.workerSeams`, add `delegationQuality` to `Observation`, and register a read-only `get_autonomy_policy`.

## HD-3 — Medium — still-open

**Evidence.** `workerPerformanceReport` (`src/farmbench/engine/worker-performance.ts:292-315`) returns only score, tier, moraleBand and resignationRisk; counters at `:136-139,149,167,177,277` stay internal. **Fix.** Return `tasksCompleted`, `coachingCount`, `warningCount`, `reworkCount`, `incidentCount` and `reliabilityScoreFor`, and spread them into the tool payload.

## HD-4 — Low — still-open

**Evidence.** `src/farmbench/tools/registry/labor-performance.ts:94-96` still returns `enablingTool: 'hire_worker'` for `FOREMAN_NOT_AUTHORISED`; the correct enabling action for an existing non-foreman is `promote_worker` (`src/farmbench/tools/registry/labor.ts:384-430`). **Fix.** Branch on worker existence/employment when constructing the error payload.

## HD-6 — Info — PARTIAL

**Evidence.** `docs/reference/scripted-year-baseline.json` seed 1 −478,835c, seeds 2/3 profitable; no delegation-only reference. **Fix.** Publish a fixed-seed delegation reference after external calibration.

## v3 findings closed by applied fixes

HD-1 and HD-5 are verified closed by the post-v3 review-metric and owner-exposure remediation. The v2 CF-1..CF-10 fixes recorded in v3 remain in place. HD-2, HD-3 and HD-4 remain open; HD-6 is partially closed by the reference-year rebalance. No NEW or REGRESSED defects in v4.

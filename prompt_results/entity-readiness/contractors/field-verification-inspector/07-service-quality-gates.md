# 07 — Service quality and gates

**Stage verdict: Partial.** Seven of the eight check kinds have live comparisons over persisted effect/state data. `calibration_check` has no live comparison in current source (FVI-05). `verify_ecosystem_credits` genuinely requires agent-filed, work-order-corroborated operations-log evidence and refuses a claim with none.

## Evidence matrix

| Gate | Result | Evidence (source symbol) | Class |
|---|---|---|---|
| Exposed | Pass | Check kinds enumerated in `VERIFY_CHECK_KINDS`; ecosystem tools registered | source-verified |
| Reachable | Pass | `verify_field` reachable; ecosystem enroll/verify reachable after completed work + bound log | source-verified |
| Executed | Pass | `evaluateVerificationCheck` compares `effectData` against `COMBINE_BOUNDS`/`SPRAYER_BOUNDS` and planter rules; `verifyEcosystemCreditsFromState` validates state evidence | source-verified (no runtime probe) |
| Effective | Partial | Bounds/records drive PASS/ISSUE; `calibration_check` always passes (FVI-05); skill/machine gate uses verifier (FVI-03); missing-record gate binds wrong order (FVI-04) | source-verified |
| Observable and recoverable | Partial | `reasons` strings name exact failures; rework hours flat 1; rework path incomplete (FVI-06) | source-verified |
| Settled and durable | Pass | Outcomes/records persisted in extended state; credit settlement unreachable (FVI-01) | source-verified |
| Repeatable and economical | Partial | Second check on new work order works; leftover gates block credit (FVI-01/FVI-06) | source-verified |

## Check-kind coverage

| Check kind | Effect compared | Bounds / logic | Live? |
|---|---|---|---|
| `dig_check` | `plant_crop` | depth present; downForce 40-150 psi; plate/meter contains crop; tender flag; skill ≥ 0.5; common condition/record | Yes (skill from verifier) |
| `stand_count` | `plant_crop` | depth present; population target present; plate/meter; tender; skill ≥ 0.5; common condition/record | Yes; issue follow-up invalid (FVI-02) |
| `coverage_check` | `spray_field` | nozzle present; pressure 15-120 psi; boom height 0.3-1.5 m; water 20-400 L/ac | Yes |
| `spray_card` | `spray_field` | same `SPRAYER_BOUNDS` + calibration-overdue check | Yes (calibration only if machine has calibrationDays) |
| `loss_check` | `harvest_crop` | cylinder concave 0-30 mm, fan 400-1500 rpm, ground speed 2-12 kph; at least one setting required | Yes |
| `bin_probe` | `harvest_crop` | same `COMBINE_BOUNDS`; persisted moisture reading ≤ 15 | Yes (lot not field-scoped, FVI-07) |
| `feed_audit` | none (standalone) | persisted ration fed vs expected components | Yes (threshold 1 component shortfall; missing spec fails) |
| `calibration_check` | none (standalone) | only `calibrationOverdue === true` | **No** — handler never supplies true (FVI-05) |

## Trace

- **Public tools.** `verify_field` (`scheduler`), `verify_ecosystem_credits` (`ecosystem_markets`).
- **Registration/availability.** `schedulerToolEntries` and `advancedSystemsToolEntries`; no prerequisite; phase M/A/E and `*`.
- **Handlers.** `verify_field` handler builds the effect/readings/record inputs and calls `evaluateVerificationCheck`; `verify_ecosystem_credits` handler calls `verifyEcosystemCreditsFromState`.
- **Engine mutation.**
  - `evaluateVerificationCheck` emits reasons from `COMBINE_BOUNDS`, `SPRAYER_BOUNDS`, planter depth/skill, plate/meter, tender, combine/sprayer settings, ration counts, persisted moisture.
  - `verifyEcosystemCreditsFromState` → `ecosystemEvidenceValid` (with state) checks field/practice and corroborated actions; `ecosystemFieldPracticeEligible` → `evaluatePracticeEvidence` requires `filedByAgent: true`, `advisory !== true`, correct `targetId`, and requires each required action; `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS` maps cover_crop→plant, nutrient_management→fertilize, habitat_strip→plant.
- **Scheduler/Night caller.** Verification is synchronous; no tick caller for the check itself. Night settlement/nav reads ecosystem records separately.
- **Persisted state/invariants.** `assertVerificationState` validates check kinds and record shape; `assertEcosystemMarketsState` (in invariants) validates records elsewhere. Stand_count follow-up order breaks plant invariant (FVI-02).
- **Observation/alert.** `get_verification_status` returns fields; `domainObservationAlerts` emits `verification:audit_readiness`; `get_ecosystem_markets` returns records.
- **Ledger/NAV.** `recordVerificationOutcome` credit path; ecosystem settlement path via `settle_ecosystem_credits`.
- **Evidence gate for ecosystem credits.** Caller must supply `loggedActions` (schema) and the handler passes an evidence object; with no `loggedActions`, `ecosystemEvidenceValid` returns false and the handler returns `REJECTED` (`invalid_evidence`). `corroboratedPracticeAction` requires a retained current-year log row bound to a completed work order on the field; `evaluatePracticeEvidence` further requires `filedByAgent: true`. A hand-typed note cannot clear it.
- **Findings.** FVI-03, FVI-04, FVI-05, FVI-07, FVI-11, FVI-13.
- **Runtime status.** Not re-probed.

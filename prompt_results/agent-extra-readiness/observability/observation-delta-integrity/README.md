# The observation-delta-integrity farmer - audit report

Prompt: `prompts/extra-prompts/observability/11-observation-delta-integrity-farmer.md`
Lens: `observationDelta` reports only real notice/work-order/cash changes that
reconcile to `buildObservation`.
Project: `/workspace/farmer-bench`.
Evidence: **source-only**. No dispatcher probe, no live model, no app run. Runtime
behavior is *not re-probed* (see [verification.md](verification.md)).

## Overall verdict

**PARTIAL - live and structurally sound, but not selectable from the published
schema and not always reconcilable.**

`observationDelta` is not a dead helper: it is exported from the public
barrels and called by the dispatcher when `get_observation` is invoked with
`mode: 'delta'` (`src/farmbench/runner/dispatcher-transcript.ts:97`). A day
change correctly falls back to the full observation, work-order counts and
changes come from the same filtered list, and the finance delta is a straight
subtraction of the published finance fields with a guarded NAV (no `?? 0`
fabrication).

Three Medium defects remain:

- `mode` is absent from the provider-facing `get_observation` schema (which
  declares no properties), so a schema-driven agent cannot request delta mode;
- `noticeCountDelta` is derived from the full notice list while
  `changes.notices` compares the 100-item capped slice, and
  `noticesDroppedDelta` disappears whenever either side has zero drops, so a
  phantom or suppressed notice delta is possible;
- the delta is computed *after* fidelity projection, so noisy jitter and
  per-tick missing-record draws are reported as record changes.

Economic result: not assessed - the lens is delta integrity.

## Findings summary

| id | severity | title |
|----|----------|-------|
| OD-01 | Medium | `mode:'delta'` is not expressible in the published `get_observation` schema |
| OD-02 | Medium | Notice count delta cannot be reconciled with the capped `changes.notices` |
| OD-03 | Medium | Delta is computed after fidelity projection, so view noise appears as changes |
| OD-04 | Low | Finance delta is not cross-checked against postings; NAV unavailability is indistinguishable from no change |
| OD-05 | Low | Deep equality uses `JSON.stringify`, so key order can fabricate "changed" records |
| OD-06 | Info | The "no live caller" suspicion is disproven - the dispatcher calls it |

Counts: 0 High, 3 Medium, 2 Low, 1 Info. Details and exact fixes in
[findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| stage (prompt section 3) | document |
|---|---|
| 1 Tool exposure | [stage-01-tool-exposure.md](stage-01-tool-exposure.md) |
| 2 Baseline view | [stage-02-baseline-view.md](stage-02-baseline-view.md) |
| 3 State mutation | [stage-03-state-mutation.md](stage-03-state-mutation.md) |
| 4 After view | [stage-04-after-view.md](stage-04-after-view.md) |
| 5 Count reconciliation | [stage-05-count-reconciliation.md](stage-05-count-reconciliation.md) |
| 6 Currency reconciliation | [stage-06-currency-reconciliation.md](stage-06-currency-reconciliation.md) |
| 7 No-change case | [stage-07-no-change-case.md](stage-07-no-change-case.md) |
| 8 Evidence and settlement | [stage-08-evidence-and-settlement.md](stage-08-evidence-and-settlement.md) |

## Key design documents

- `lat.md/tools.md#Observations`
- `lat.md/runner-internals.md#Observation and result caching`
- `lat.md/finance.md#Night settlement`
- `README.md` (project root)

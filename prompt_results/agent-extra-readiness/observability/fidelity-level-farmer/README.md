# The fidelity-level farmer - audit report

Prompt: `prompts/extra-prompts/observability/10-fidelity-level-farmer.md`
Lens: full/noisy/delayed/missing views change only what the model sees.
Project: `/workspace/farmer-bench`.
Evidence: **source-only**. No dispatcher probe, no live model, no app run. Runtime
behavior is *not re-probed* (see [verification.md](verification.md)).

## Overall verdict

**PARTIAL - structurally view-only, but delayed and missing are not faithful.**

The core guarantee holds by construction: both transforms are pure functions of
the observation/read payload, they never receive farm state, and `full` returns
the input untouched (`applyObservability` returns the same reference;
`applyAgentObservability` returns the value). The main observation projection is
applied at the prompt boundary, and every read-only tool result is projected
through the same policy when a non-full level is configured.

The fidelity *semantics* are where it breaks:

- the generic **missing** projection deletes records from reads but leaves
  sibling totals, cursors and derived fields at their pre-projection values -
  its own note says "sibling totals remain as originally reported";
- the generic **noisy** projection applies *relative* noise to keys whose
  magnitudes were designed as absolute (`healthPct` 3 -> +/-300%,
  `soilTemperatureC` 1 -> +/-100%), unlike the main observation's additive
  treatment;
- **delayed** hides only records dated exactly today under five key names
  (future-dated records and other date-bearing keys survive), can drop a whole
  parent record because one nested child is dated today, and clears *all*
  postings/events rather than only current-day ones;
- the delayed transform filters notices without updating `noticeCount`.

Economic result: not assessed - the lens is view correctness.

## Findings summary

| id | severity | title |
|----|----------|-------|
| FL-01 | Medium | Missing projection removes records but keeps totals, cursors and derived counts |
| FL-02 | Medium | Noisy magnitudes are relative for additive-intent keys (`healthPct`, `soilTemperatureC`) |
| FL-03 | Medium | Delayed hides only exact current-day records; future dates leak and nested records are mis-filtered |
| FL-04 | Medium | Delayed clears all postings/events and leaves `noticeCount` stale |
| FL-05 | Low | Missing main observation leaves capacity and cross-references stale |
| FL-06 | Low | The same level behaves differently on the observation vs tool reads |
| FL-07 | Low | Noisy values are unclamped and can leave physical ranges |
| FL-08 | Info | Mutation results bypass the projection by design |
| FL-09 | Info | The `full` level carries no `observability` metadata or report key |

Counts: 0 High, 4 Medium, 3 Low, 2 Info. Details and exact fixes in
[findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| stage (prompt section 3) | document |
|---|---|
| 1 Tool exposure | [stage-01-tool-exposure.md](stage-01-tool-exposure.md) |
| 2 View application | [stage-02-view-application.md](stage-02-view-application.md) |
| 3 Full fidelity | [stage-03-full-fidelity.md](stage-03-full-fidelity.md) |
| 4 Noisy fidelity | [stage-04-noisy-fidelity.md](stage-04-noisy-fidelity.md) |
| 5 Delayed fidelity | [stage-05-delayed-fidelity.md](stage-05-delayed-fidelity.md) |
| 6 Missing fidelity | [stage-06-missing-fidelity.md](stage-06-missing-fidelity.md) |
| 7 Action and settlement | [stage-07-action-and-settlement.md](stage-07-action-and-settlement.md) |
| 8 Evidence and settlement | [stage-08-evidence-and-settlement.md](stage-08-evidence-and-settlement.md) |

## Key design documents

- `lat.md/providers.md#Fidelity and perturbation`
- `lat.md/tools.md#Observations`
- `lat.md/providers.md#Agent observability`
- `README.md` (project root)

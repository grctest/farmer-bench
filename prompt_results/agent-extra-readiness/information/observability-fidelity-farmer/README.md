# Observability-fidelity farmer

Audit of the narrow lens: **fidelity levels edit only the prompt/read view and never canonical state or settled values**. Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime status: **not re-probed** (no dispatcher probe authorized in this environment).

## Overall verdict

**Partially functional.** The view-only guarantee for canonical state holds on every traced path: `applyObservability` and `applyAgentObservability` are pure, return new objects, and are only consumed by prompt building and read-result projection. Two presentation defects were found: the `delayed` level leaves `noticeCount` stale, and the `full` level emits no `observability.reportKey`, so fidelity-grouped results cannot identify full runs. Read-tool payloads are fidelity-projected by design (documented), so the stricter "byte-identical payloads" expectation is not met even though canonical state is untouched.

### Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional**. All five original findings re-derived from current source and confirmed (5 confirmed, 1 corrected scope on F-10-01, 0 invalidated, 1 new Low: `missing` omits records per tick so delta mode reports phantom changes). F-10-02's proposed metadata-on-`full` option would change prompt goldens; a side channel is the safe fix. See [findings-and-fixes.md](./findings-and-fixes.md#enhancement-pass-summary) and [verification.md](./verification.md#enhancement-pass).

## Technical vs economic result

- Technical: canonical-state fidelity isolation **passes**; prompt/read-view consistency **partially passes** (2 Medium/Low defects).
- Economic: settled cash/NAV are derived from `FarmRun.state` and are never read back from a projected observation, so fidelity cannot change settlement. Not re-probed at runtime.

## Stage documents

| Stage | Document | Result |
| --- | --- | --- |
| 1 | [stage-1-canonical-baseline.md](./stage-1-canonical-baseline.md) | Baseline state is canonical; fidelity applied after observation build. |
| 2 | [stage-2-prompt-view.md](./stage-2-prompt-view.md) | `applyObservability` is pure and prompt-only. |
| 3 | [stage-3-observation-build.md](./stage-3-observation-build.md) | `buildObservation` has no fidelity input; applied at presentation. |
| 4 | [stage-4-tool-payloads.md](./stage-4-tool-payloads.md) | Read payloads projected by design; mutation payloads untouched. |
| 5 | [stage-5-alerts.md](./stage-5-alerts.md) | Alerts are transformed/withheld; critical-alert remedy kept in prompt window. |
| 6 | [stage-6-round-trip.md](./stage-6-round-trip.md) | Identical calls mutate identical canonical state; projection is post-commit. |
| 7 | [stage-7-settlement.md](./stage-7-settlement.md) | Cash/NAV come from state, not projection. |
| 8 | [stage-8-evidence-settlement.md](./stage-8-evidence-settlement.md) | Fixed-seed year evidence not re-probed; source evidence documented. |

See [findings-and-fixes.md](./findings-and-fixes.md) and [verification.md](./verification.md).

# Testing prompt: Worker illness and reassignment

Audit report for `prompts/testing_prompts/04-worker-illness-reassignment-farmer.md`. Re-derived from the current tree on 2026-12-28 by source tracing plus a fixed-seed subset probe (no live model provider, no full season).

## Verdict

**Supported and testing-ready (post-implementation, 2026-12-31).** The seeded Night illness roll, availability gate, refusal with an unchanged order, reassignment to a qualified hand, Night recovery, and observation/invariant surfaces all resolve in current source and in the fixed-seed probe. Findings F1–F3 are implemented and verified: illness refusals and the WORKER_ILLNESS notice now point to reassignment instead of `rest_worker`, the same-operator gate is regression-tested, and the foreman reassignment test harness passes the catalog and reaches its assertions.

- Technical support: all five continuity steps have `source-verified` anchors; onset, availability, refusal, reassignment, recovery, observation and invariants were also `runtime-probed` at seed `271`.
- Original audit residual findings F1–F3 were guidance/test-harness issues, not gate holes. They are now resolved; see [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Original audit verdict (preserved)

**Supported** — the seeded Night illness roll, availability gate, refusal with an unchanged order, reassignment to a qualified hand, Night recovery, and observation/invariant surfaces all resolve in current source and in the fixed-seed probe.

- Technical support: all five continuity steps have `source-verified` anchors; onset, availability, refusal, reassignment, recovery, observation and invariants were also `runtime-probed` at seed `271`.
- Residual findings were guidance/test-harness issues, not gate holes; see [findings-and-fixes.md](findings-and-fixes.md).

## Fixed scenario

| Field | Value |
|---|---|
| Seed | `271` |
| Ruleset / config | `standard` (`buildStartingState(catalog)`, `configId: "standard"`) |
| Opening | Year 0, day 1, morning, `ticks = 0`; no workers; field `F-001` |
| Horizon | 3 Night ticks (ticks 3, 7, 11) covering onset and recovery |
| Workers | `W-F1` (field, skill 1), `W-H` (operator, skill 1, `equipment_training` for probe qualification) |
| Work order | `WO-ILL`, `verify_field`, field `F-001`, 10 acres, queued |

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | 12 checked, 12 present in tree |
| lat.md references | 5 checked, 5 resolved |
| Fixed-seed probe | onset, refusal, reassignment, recovery all pass |
| Invariant validation | passes after onset, reassignment, and recovery |
| Existing unit tests | `workers-field-worker.test.ts`: 25 pass / 0 fail; `workers-foreman.test.ts` illness-reassignment tests: 2 pass / 0 fail (harness now passes `catalog`; 19 pass / 6 fail overall, the 6 failures are unrelated FW-01/02/04/06/09 areas outside this report) |

## Report contents

- [continuity-path.md](continuity-path.md) — per-step source trace and probe results
- [findings-and-fixes.md](findings-and-fixes.md) — findings and positive/negative regression scenarios
- [verification.md](verification.md) — anchor ledger, probe results and test outcomes

## Method

- Evidence classes: `source-verified` for every continuity step; `runtime-probed` for the fixed-seed subset run against the public `find_tool`/`hire_worker`/`delegate_work_order` handlers and the Night system.
- Source anchors were checked for file presence, symbol presence, export status, and identifier occurrences across `src/`.
- The fixed scenario used no live model provider and did not run a season. The probe lives in `/tmp` and left `src/`, tests, catalogs, config and `lat.md/` untouched.


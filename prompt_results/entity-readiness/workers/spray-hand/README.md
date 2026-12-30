# The spray hand (FarmBench individual-entity audit)

Static audit report for `prompts/plan-prompt/workers-09-spray-hand.md`, re-derived from the current source tree on **2026-12-30**.

## Overall verdict

**Partially functional** — source-verified. The role, its two certifications, the scheduler gate, the label hull, the drift/hygiene seams and the payroll/scoring path exist as live code, but several advertised behaviours are incomplete or inconsistent and no fixed-seed dispatcher runtime probe was executed.

- **Technical support:** Partially functional. The identity → hire → certify → bind → execute → settle chain resolves to real handlers and mutations. Known gaps: the spray standing duty blocks spray binding without producing work or hours (SPRAY-04), spray quality is skill-blind (SPRAY-06), the drift-direction geometry is contradictory across the label gate and `driftComplaintRisk` (SPRAY-02), the new geometry helper has no live caller (SPRAY-03), and the changeover/calibration paths depend on the caller naming the sprayer and on the wrong machine (SPRAY-10, SPRAY-11).
- **Economic result:** not re-probed. No seed, ruleset, opening scenario or 365-day run was executed in this pass.

## Evidence summary

| Check | Result |
|---|---|
| Named source anchors resolved | 34/34 |
| Declaration-only anchors | 1 (`applicationConditionsFromGeometry`) |
| Cited source files missing | 1 (`labor-management.ts`, American spelling) |
| Runtime probes | none (not re-probed) |
| Evidence classes used | `source-verified` only |

## Report contents

- [verification.md](verification.md) — anchor/file verification method and results
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [stage-01-identity.md](stage-01-identity.md)
- [stage-02-conditions.md](stage-02-conditions.md)
- [stage-03-certification.md](stage-03-certification.md)
- [stage-04-scheduling.md](stage-04-scheduling.md)
- [stage-05-delegation.md](stage-05-delegation.md)
- [stage-06-payroll.md](stage-06-payroll.md)
- [stage-07-safety.md](stage-07-safety.md)
- [stage-08-performance.md](stage-08-performance.md)
- [stage-09-label-gates.md](stage-09-label-gates.md)
- [stage-10-drift.md](stage-10-drift.md)
- [stage-11-hygiene.md](stage-11-hygiene.md)
- [stage-12-failures.md](stage-12-failures.md)
- [stage-13-economics.md](stage-13-economics.md)

## Method

- Worked source-first: `lat.md/` design docs, then `TOOL_REGISTRY` / `availableToolsForState` / `validateToolArgs` / `invokeTool`, then handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
- No `bun test`, full check chain or live model provider was run.
- Evidence classes: every claim in this report is `source-verified` against the current tree unless marked otherwise. No `runtime-probed` claims are made.
- The report replaces the previous contents of this folder; `prior/` and `probes/` were left untouched.

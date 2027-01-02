# The spray hand (FarmBench individual-entity audit)

Static audit report for `prompts/plan-prompt/workers-09-spray-hand.md`, re-derived from the current source tree on **2026-12-30**, with implementation and verification completed on **2026-01-02**.

## Overall verdict

**Functional** — all 11 findings (SPRAY-01..SPRAY-11) are implemented in the current tree and verified by targeted tests (`tests/unit/entity-readiness/workers-spray-hand-findings.test.ts`, 19 pass). The identity → hire → certify → bind → execute → settle chain resolves to real handlers and mutations.

- **Technical support:** Functional. SPRAY-01/02/03/06/07/10 were already fixed in the tree and are now locked by regression tests (bufferM no longer a sensitive distance; one downwind convention across label geometry and `driftComplaintRisk`; `applicationConditionsFromGeometry` wired into both label-check paths; spray efficacy reads `workerSkillFactor`; settlement reads the label REI; `runNightDomainPasses` exported). SPRAY-04/05/08/09 were fixed in this pass: spray standing duties reserve the field's pass instead of starving the hand and now record hours/completions and surface in `gaps`; the RUP credential is `sprayer_applicator` alone; the changeover gate and calibration resolve the sprayer from the bound power unit's attachment. SPRAY-11 is a docs-only citation correction already reflected in the prompt.
- **Economic result:** not re-probed. No seed, ruleset, opening scenario or 365-day run was executed in this pass.

## Evidence summary

| Check | Result |
|---|---|
| Named source anchors resolved | 34/34 |
| Declaration-only anchors | 0 (`applicationConditionsFromGeometry` is now wired into both label-check paths) |
| Cited source files missing | 1 (`labor-management.ts`, American spelling — docs citation only, SPRAY-11) |
| Runtime probes | targeted bun tests only (unit/entity-readiness) |
| Findings implemented | 11/11 (SPRAY-01..SPRAY-11) |
| Evidence classes used | `source-verified`, `test-verified` |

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
- Targeted `bun test` runs only (`tests/unit/entity-readiness/workers-spray-hand-findings.test.ts`: 19 pass, plus the adjacent spray workforce suites). No full check chain and no live model provider.
- Evidence classes: `source-verified` for the static pass, `test-verified` for the implemented findings. No `runtime-probed` 365-day run is claimed.
- The report replaces the previous contents of this folder; `prior/` and `probes/` were left untouched.

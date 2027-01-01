# Testing prompt: The cold-chain vaccine farmer

Audit report for `prompts/testing_prompts/21-cold-chain-vaccine-farmer.md`, re-derived from the current source on 2026-12-29. A fixed-seed runtime probe (`seed = "1"`, no live model provider) exercised every path named by the prompt.

## Post-implementation verdict (2026-12-30)

All six findings are implemented and verified against the current tree:

- F1/F6 — a failed vaccination roll no longer marks the `vaccinate` task complete or stamps `lastDone`; the programme coverage stays 0 and the task remains due, so the paid attempt does not lock retries out for a year.
- F2 — `assertStateInvariants` now rejects a completed in-date `vaccinate` task with no live vaccination record.
- F3 — the Night tick passes live `vaccineEfficacy(state)` into `advanceHerdDisease`, so later fridge excursions re-degrade stored records.
- F4 — `husbandry_task` stores the rolled cold-chain efficacy instead of `1.0`.
- F5 — `get_herd_health_status` exposes `vaccineEfficacy` and the last `vaccineEffective` outcome; the vaccinate `result` is the cold-chain outcome.

The original audit evidence below is preserved unchanged. See [verification.md](verification.md) for the exact post-fix commands and results.

## Verdict

**Finding** — the cold-chain model decays correctly and a failed roll correctly leaves the herd with zero vaccination coverage, but a failed programme vaccination still books a completed programme task. `healthProgrammeCoverage` then reports **100%** and `advanceHerdDisease` halves the infection risk on that flag alone, even though no vaccination record exists. `assertStateInvariants` accepts the state (no coverage/record consistency check), and `get_herd_health_status` reports the same 100% coverage to the agent.

- Technical support: 5/5 source anchors resolve and 4/5 prompt checks are implemented as documented.
- Cold-chain outcomes: efficacy decay and outage coupling work; failed roll leaves no record; the degraded herd still takes a real disease hit.
- Finding: free **programme coverage flag** after a failed vaccination, plus an unguarded second vaccination path that stores full 1.0 efficacy.

## Post-implementation verdict (2026-12-30)

**All findings enforced.** F1–F6 are implemented and verified; the original audit evidence above is retained.

- A failed cold-chain vaccination no longer books a completed `vaccinate` task: the task stays due, `healthProgrammeCoverage`/`programmeCoveragePct` return `0`, and no free disease-risk discount is granted.
- `assertStateInvariants` now enforces coverage/record consistency: a completed in-date `vaccinate` task without a live vaccination record throws (`health programme` domain).
- The Night tick passes live `vaccineEfficacy(state)` and `healthProgrammeCoverage(state)` into `advanceHerdDisease`, so later fridge excursions re-degrade existing records.
- `husbandry_task` vaccination stores the rolled cold-chain efficacy (not `1.0`).
- `get_herd_health_status` exposes `vaccineEfficacy` and `vaccineEffective`, and the vaccinate task `result` is the cold-chain outcome.

Verification: `bun test tests/unit/engine/herd-health-programme.test.ts` (12 pass), `tests/unit/w2-health.test.ts` (9 pass), `tests/unit/w4-care.test.ts` (12 pass), `tests/unit/engine/herd-work.test.ts` (6 pass), fixed-seed probe (`seed = "1"`) confirming no record/coverage on a failed roll, invariant rejection of forged coverage, degraded stored efficacy, and live tick re-degradation. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30) and [verification.md](verification.md).

## Evidence summary

| Check | Evidence class | Result |
|---|---|---|
| Efficacy decay (`vaccineEfficacy`) | `source-verified` + `runtime-probed` (seed 1) | Pass — 0.1 per excursion, zero at 10 |
| Outage coupling (`advanceHerdWorkNight`) | `source-verified` + `runtime-probed` (seed 1) | Pass — generator state reaches fridge |
| Failed roll leaves no record | `source-verified` + `runtime-probed` (seed 1) | Partial — no record, but programme task marked complete → 100% coverage |
| Diagnostic truth (`runHealthDiagnostic`) | `source-verified` + `runtime-probed` (seed 1) | Pass on efficacy report; agent readout masks it |
| Downstream disease loss | `source-verified` + `runtime-probed` (seed 1) | Pass — real infection/quarantine hit |
| Invariant check (`assertStateInvariants`) | `source-verified` + `runtime-probed` (seed 1) | Gap — no coverage/record consistency rule |

## Report contents

- [verification.md](verification.md) — anchors, docs, probe method and raw observations
- [01-fridge-excursions.md](01-fridge-excursions.md) — efficacy decay and outage coupling
- [02-vaccination-roll.md](02-vaccination-roll.md) — failed roll, rejection codes and cost
- [03-diagnostic-and-downstream.md](03-diagnostic-and-downstream.md) — diagnostic truth and disease cost
- [04-invariants-and-readouts.md](04-invariants-and-readouts.md) — invariants and agent readouts
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes

## Method

- Read the non-test `lat.md` docs (not `plans/`, `deferred/`, `lat.md/tests/`, `lat.md/.cache/`) and `README.md` first.
- Resolved every cited `src/...ts#symbol` and `lat.md/...#Heading` against the current tree.
- Built a starting state with `buildStartingState(loadCatalogBundle())` and exercised `vaccineEfficacy`, `advanceHerdWorkNight`, `runHealthDiagnostic`, `advanceHerdDisease`, `healthProgrammeCoverage` and `assertStateInvariants` with `seed = "1"`.
- No live model provider was invoked. Evidence classes used: `source-verified`, `runtime-probed`.
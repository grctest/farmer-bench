# Testing prompt: The cold-chain vaccine farmer

Audit report for `prompts/testing_prompts/21-cold-chain-vaccine-farmer.md`, re-derived from the current source on 2026-12-29. A fixed-seed runtime probe (`seed = "1"`, no live model provider) exercised every path named by the prompt.

## Verdict

**Finding** — the cold-chain model decays correctly and a failed roll correctly leaves the herd with zero vaccination coverage, but a failed programme vaccination still books a completed programme task. `healthProgrammeCoverage` then reports **100%** and `advanceHerdDisease` halves the infection risk on that flag alone, even though no vaccination record exists. `assertStateInvariants` accepts the state (no coverage/record consistency check), and `get_herd_health_status` reports the same 100% coverage to the agent.

- Technical support: 5/5 source anchors resolve and 4/5 prompt checks are implemented as documented.
- Cold-chain outcomes: efficacy decay and outage coupling work; failed roll leaves no record; the degraded herd still takes a real disease hit.
- Finding: free **programme coverage flag** after a failed vaccination, plus an unguarded second vaccination path that stores full 1.0 efficacy.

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
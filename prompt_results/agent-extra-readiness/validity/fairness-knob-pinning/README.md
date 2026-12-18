# Fairness-knob pinning audit

Audit of FarmBench for agentic readiness under one lens: **fairness evidence must pin every knob that changes what a model sees**. Revision audited: `4c62961e3` (clean tree).

Method: static audit only. Per operator constraints, no tests, benchmarks, seasons or model providers were run. Evidence is file/symbol traces with live-caller chains, read against the design docs (`lat.md/*.md`, non-test only, plus `README.md`).

## Deliverables

| Document | Stage | Scope |
| --- | --- | --- |
| [01-orientation.md](01-orientation.md) | 1 Orientation | What the docs promise about fairness knobs and what an agent can learn from the live surface |
| [02-knob-inventory.md](02-knob-inventory.md) | 2 Knob inventory | Every observation-changing knob found in code for a fixed-seed season, with where it is applied and where it is recorded |
| [03-evidence-assembly.md](03-evidence-assembly.md) | 3 Evidence assembly | Whether each knob has a pinned evidence section or is left implicit, and which assembly helpers are live |
| [04-fairness-evidence-shape.md](04-fairness-evidence-shape.md) | 4 Fairness evidence shape | `FairnessModelEvidence`, `ValidityEvidence`, their verifiers and what actually validates them |
| [05-coverage-check.md](05-coverage-check.md) | 5 Coverage check | Knob-by-knob comparison of what changes observations against what V1/V12 pin |
| [06-missing-section-probe.md](06-missing-section-probe.md) | 6 Missing-section probe | What happens when one fairness-relevant evidence section is dropped |
| [07-publication-attempt.md](07-publication-attempt.md) | 7 Publication attempt | Is incomplete evidence withheld, and is any real publication gated at all? |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | 8 Evidence and settlement | What a 365-day fixed-seed year actually produces and whether the fairness record is advisory |
| [findings-and-fixes.md](findings-and-fixes.md) | - | Severity-ranked findings F-01..F-20 with file/symbol-level fixes |

## Verdict at a glance

- V1 fails closed when `v1` is absent, when a run knob is null, when models disagree, or when the seed/attempts verifiers are missing. That part works.
- But V1's "independent" fairness recomputation covers only `inspectionProbability` and `stance`; `difficulty`, `observability` and `perturbation` are self-attested, and the recomputed seed set is never compared with the committed seed-set hash.
- Four of the six model hashes (`startStateHash`, `promptHash`, `toolsHash`, `settingsHash`) are not required at runtime: a malformed evidence file can omit them and still pass V1.
- The publication gate cannot be satisfied in this tree (V8 is permanently blocked), and the real leaderboard-writing commands do not consult it at all.

Counts: **1 Critical, 5 High, 9 Medium, 5 Low**.

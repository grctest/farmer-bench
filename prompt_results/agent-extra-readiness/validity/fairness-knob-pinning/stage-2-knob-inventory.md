# Stage 2 - Knob inventory

Enumerate every knob that changes a model's observation from a fixed-seed run: prices, rules, catalog, calibration, and the run knobs.

## What the loop expects

Each observing knob should be traceable to a pinned field in the fairness evidence.

## Knob inventory

| Knob | Changes observation? | Pinned by V1? | Where |
|---|---|---|---|
| Season seed / seed set | Yes (weather, markets, events) | Yes, via `seedSetHash` + recomputed commitment | `gates.ts:51-64`, `681-687` |
| Start state | Yes | Yes, `startStateHash` | `gates.ts:670` |
| Prompt / context window | Yes | Yes, `promptHash` | `gates.ts:671` |
| Ruleset | Yes | Yes, `rulesHash` (+ recomputed committed rules hash) | `gates.ts:672`, `710-716` |
| Tool surface / schemas | Yes | Yes, `toolsHash` | `gates.ts:673` |
| Model settings | Yes | Yes, `settingsHash` | `gates.ts:674` |
| Inspection probability | Yes | Yes | `gates.ts:675`, `688-698` |
| Stance | Yes | Yes | `gates.ts:676` |
| Difficulty | Yes | Yes | `gates.ts:677` |
| Observability | Yes | Yes | `gates.ts:678` |
| Perturbation | Yes | Yes | `gates.ts:679` |
| Catalog contents | Yes (tools, products, prices) | **No** | absent from `FairnessModelEvidence` (`gates.ts:51-64`) |
| Calibration / bands | Indirectly (waivers, values) | **No** (separate V8, not per-model) | `gates.ts:906-927` |
| Scoring policy | Yes (objective) | Yes, via `committedScoringHash` verifier | `gates.ts:717-721` |

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Type fields are readable. |
| Reachable | Pass | `ValidityEvidence.v1.models`. |
| Executed | Pass | Source trace. |
| Effective | Partial | Catalog and calibration knobs have no fairness pin. |
| Observable/recoverable | Pass | Missing knobs are enumerable from the type. |
| Settled/durable | Pass | Static. |
| Repeatable/economical | Pass | Static. |

## Verdict

Partially functional. The run knobs are pinned, but the inventory is incomplete: a catalog hash is a known drift dimension elsewhere (`detectAdapterDrift`, `src/farmbench/validity/bundles.ts`, described in `lat.md/validity-evidence.md:45`) yet is not part of fairness evidence (F-02-01).

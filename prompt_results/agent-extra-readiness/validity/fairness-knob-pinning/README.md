# Prompt: The fairness-knob-pinning farmer

Audit of `prompts/extra-prompts/validity/02-fairness-knob-pinning-farmer.md`.
Re-derived from the current tree with fixed-seed (`--seed 1`) probes on 2026-12-29.
Implementation status appended on 2027-01-01.

## Verdict

**Implemented at the root cause — all eight findings (F1–F8) are fixed and regression-tested.**

- Missing fairness evidence still fails closed: `evaluateValidityGates` returns V1 `pass:false` (`required evidence was not supplied`) and `farmbench publish` refuses.
- V1 is now **satisfiable on the production verifier path**: the committed seed-set hash is recomputed in the fairness domain from the sealed attempt manifests, independent of the season-seed commitment (F1).
- All seven pin hashes (`seedSetHash`, `startStateHash`, `promptHash`, `rulesHash`, `toolsHash`, `settingsHash`, `catalogHash`) are produced from manifests, required non-empty, and independently recomputed by V1 (F2, F3).
- The **catalog** is pinned through `catalogHash` derived from `runConfigIdentity.catalogHash` (F3).
- The season path assembles V1 from sealed manifests via `fairnessBundleFromSeason` and passes `attempts` to `createProductionVerifiers` (F4).
- `--observability missing` is a valid catalog level (F5), the agent-facing tools publish the fairness knobs and run config (F6), a fresh data dir loads as an empty board (F7), and `assertFairnessSettings` is called by `evaluateFairness` and rejects empty pins (F8).

## Evidence summary

| Check | Result | Class |
|---|---|---|
| V1 fairness record enumerates observing knobs | yes — 7 hashes + catalogHash + 5 knobs | `source-verified` |
| Missing V1 section fails closed | yes — `required evidence was not supplied` | `runtime-probed` |
| Unset run knob fails closed | yes — `runKnobsPinned=false` | `runtime-probed` |
| V1 passes with empty pin hashes | **no** — `pinHashesPresent=false` | `runtime-probed` |
| V1 passes with fabricated pin hashes | **no** — `fairness=mismatch` | `runtime-probed` |
| V1 satisfiable with production verifiers | **yes** — V1 `pass:true` (seed 1) | `runtime-probed` |
| Catalog pinned by V1 | **yes** — `catalogHash` compared and recomputed | `runtime-probed` |
| `--observability missing` reachable | **yes** — resolves and runs | `runtime-probed` |
| Publication withheld on missing V1 | yes — `publish` exit 1, `allowed:false` | `runtime-probed` |
| Agent orientation exposes fairness knobs | **yes** — `get_validity_status.fairness.knobs`, `get_observation.runConfig` | `runtime-probed` |
| Fairness evidence assembled from a season | **yes** — `fairnessBundleFromSeason` wired into the season CLI | `source-verified` |

Implementation details and per-finding evidence are in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status).

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-knob-inventory.md](02-knob-inventory.md)
- [03-evidence-assembly.md](03-evidence-assembly.md)
- [04-fairness-evidence-shape.md](04-fairness-evidence-shape.md)
- [05-coverage-check.md](05-coverage-check.md)
- [06-missing-section-probe.md](06-missing-section-probe.md)
- [07-publication-attempt.md](07-publication-attempt.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Evidence classes: `source-verified` (file/symbol pair with a live-caller chain) and `runtime-probed` (fixed-seed `--seed 1` probe output recorded under `probes/`).
- Probes run against `createRun({seed:'1'})`, `createSession`, `invokeTool` (the public dispatcher surface), `evaluateValidityGates`/`validityReleaseReport`, and the `farmbench validity` / `farmbench publish` CLI. No model provider was invoked.
- Probe sources and raw outputs are in `probes/`. Findings F1–F8 were subsequently implemented in `src/` with regression tests; see [findings-and-fixes.md](findings-and-fixes.md#implementation-status).


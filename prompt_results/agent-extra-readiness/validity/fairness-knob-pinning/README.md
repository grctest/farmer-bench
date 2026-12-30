# Prompt: The fairness-knob-pinning farmer

Audit of `prompts/extra-prompts/validity/02-fairness-knob-pinning-farmer.md`.
Re-derived from the current tree with fixed-seed (`--seed 1`) probes on 2026-12-29.

## Verdict

**Fail-closed at the section, broken at the pin.**

- A missing fairness evidence section does fail closed: `evaluateValidityGates` returns V1 `pass:false` with `required evidence was not supplied`, and `farmbench publish` refuses (exit 1, `allowed:false`).
- But the fairness record itself is not verifiable end-to-end:
  - V1 is **unsatisfiable on the production verifier path**. `evaluateFairness` requires every model's `seedSetHash` to equal both the season-seed commitment (`commitSeasonSeed`) and the manifest-recomputed seed-set hash (`canonicalHash({domain:'farmbench-fairness-seed-set-v1', ...})`). Those are different values, so V1 fails with `fairness=mismatch` even when every other V1 condition holds (`runtime-probed`, seed 1).
  - Four of the pin hashes (`startStateHash`, `promptHash`, `toolsHash`, `settingsHash`) have **no producer and no recomputation** anywhere in `src/`. All four may be empty strings and V1 still passes (`runtime-probed`).
  - The **catalog** changes what the model sees (prices, crop rows, calibration) but has no field in `FairnessModelEvidence`; changing a catalog price changes the seed-1 observation hash while V1 never compares catalogs (`runtime-probed`).
- Two further reachable defects break knob pinning: `--observability missing` crashes `createRun` (`unknown observability level: missing`), and the agent-facing `get_validity_status` tool never names the observation-affecting knobs or their evidence pins.

## Evidence summary

| Check | Result | Class |
|---|---|---|
| V1 fairness record enumerates observing knobs | partial — 7 hashes + 5 knobs, no catalog | `source-verified` |
| Missing V1 section fails closed | yes — `required evidence was not supplied` | `runtime-probed` |
| Unset run knob fails closed | yes — `runKnobsPinned=false` | `runtime-probed` |
| V1 passes with empty pin hashes | **yes** — fail-open on 4 pins | `runtime-probed` |
| V1 passes with fabricated pin hashes | **yes** — not recomputed | `runtime-probed` |
| V1 satisfiable with production verifiers | **no** — `fairness=mismatch` (seed 1) | `runtime-probed` |
| Catalog pinned by V1 | **no** — observation changes, no V1 field | `runtime-probed` |
| `--observability missing` reachable | **no** — RangeError from catalog | `runtime-probed` |
| Publication withheld on missing V1 | yes — `publish` exit 1, `allowed:false` | `runtime-probed` |
| Agent orientation exposes fairness knobs | no — gate ids only | `runtime-probed` |
| Fairness evidence assembled from a season | no — no collector builds V1 | `source-verified` |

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
- Probe sources and raw outputs are in `probes/`. No `src/`, test, catalog, config or `lat.md/` file was modified.


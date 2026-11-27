# Dead-stock and disposal farmer — agent readiness v6

## Overall verdict: Partially functional

Disposal deadlines, method fees, Night compounding, death movements and pathogen coupling are live, and the disposal clock is now observed. Two vocabulary paths exist and only one records completion: `husbandry_task task=dispose` writes a care task that clears the clock, while `manage_predation action=dispose` pays a fee but never records completion, so compounding continues. Waste inspection and notice-fine helpers remain unpublished dead code. Source-only audit; no runtime success is claimed.

- **Technical support:** Partially functional — the husbandry path settles, but the predation path and inspection seam are incomplete.
- **Economic viability:** Not verifiable — no disposal-timing counterfactual; committed reference seed 1 is unprofitable.

## Scope

Persona: a mortality manager disposing promptly by severity-scaled deadlines, picking the best cost/risk method and satisfying inspectors. Out of scope: mortality prevention, disease treatment, predator control, marketing, household life. Horizon: 365 days; `standard` and `realism_v1` distinguished because compounding is ruleset-gated.

## Method and evidence

Prompt read in full; non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, and current `src/` registries, disposal/compounding engines, predation, waste, Night finance, observation and invariants were traced. Prior `agent-readiness-v4` findings were consulted only after current-source analysis as leads. No tests, check chain, CLI, scripts, probes or providers were run.

Labels: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 4 |
| Low | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Deadlines | Partially functional | [stage-2-deadlines.md](stage-2-deadlines.md) |
| 3 Method choice | Not functional | [stage-3-method-choice.md](stage-3-method-choice.md) |
| 4 Compounding | Partially functional | [stage-4-compounding.md](stage-4-compounding.md) |
| 5 Pathogen risk | Partially functional | [stage-5-pathogen-risk.md](stage-5-pathogen-risk.md) |
| 6 Inspection | Not functional | [stage-6-inspection.md](stage-6-inspection.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **DS-A (High):** `chooseDisposalMethod` never records a `dispose` care task, so `disposalClock`/`staleDisposalClock` never see the predation-path completion and compounding continues.
- **DS-B (High):** waste inspection and notice-fine helpers have no live caller and no inspection tool exists.
- **DS-C (Medium):** multiple deaths collapse to `Math.max(...deathOrdinals)`; one dispose ordinal clears all earlier deaths.
- **DS-D (Medium):** compounding is off in default `standard` runs (opt-in flag only).
- **DS-E (Medium):** `render`/`bury` and `renderer`/`compost` vocabularies diverge between the two tools.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

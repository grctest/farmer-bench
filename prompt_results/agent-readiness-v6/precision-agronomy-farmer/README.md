# Precision-agronomy / data-driven crop farmer — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** The information stack is substantially wired: sensors, subscriptions, advice, soil tests, zones/prescriptions, imagery, VRI, beneficials, wildlife control and strip trials reach real state and settlement. Residual source-verified gaps are enabling-tool payload loss, an unwired tool-reference validator and the absence of persona-pure ROI evidence. No runtime success is claimed.

- **Technical support:** Partial. Information products are live and mostly truth-hygienic; failure payloads and enabling-tool validation remain incomplete.
- **Economic viability:** Not demonstrated. No information-pure profitable reference exists; committed whole-farm artifacts show a seed-1 loss.

## Scope

`prompts/08-precision-agronomy-farmer.md` §3 stages 1–7: orientation, information investment, ground truth, imagery/prescriptions, targeted intervention, strip trials and sale/profit. Livestock, bees, greenhouse capital, processing and land expansion are excluded except where an information tool depends on them.

## Method and evidence labels

Read the prompt in full, all non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`, then current `src/`. Prior audits consulted only after current-source analysis, as leads. Labels: **source-verified**, **committed-artifact**, **historical**; nothing runtime-probed. No tests, CLI commands, scripts, runtime probes or live providers were run.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 0 | 1 | 2 | 0 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Invest in information | Partially functional | [stage-2-invest-in-information.md](stage-2-invest-in-information.md) |
| 3 Ground truth | Partially functional | [stage-3-ground-truth.md](stage-3-ground-truth.md) |
| 4 Imagery and prescriptions | Partially functional | [stage-4-imagery-and-prescriptions.md](stage-4-imagery-and-prescriptions.md) |
| 5 Targeted intervention | Partially functional | [stage-5-targeted-intervention.md](stage-5-targeted-intervention.md) |
| 6 Experiments | Partially functional | [stage-6-experiments.md](stage-6-experiments.md) |
| 7 Sale and profit | Not verifiable | [stage-7-sale-and-profit.md](stage-7-sale-and-profit.md) |

## Top open issues

1. PRC-01 — `apply_imagery_prescription` drops the engine's `NO_MANAGEMENT_ZONES` enabling payload.
2. PRC-02 — `validateToolReference`/`registeredToolNames` have no live callers, so enabling-tool names are not validated against the registry.
3. PRC-03 — no information-pure profitable reference.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

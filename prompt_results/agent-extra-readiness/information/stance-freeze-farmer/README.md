# Stance-freeze farmer — audit index

Re-run of `prompts/extra-prompts/information/11-stance-freeze-farmer.md` against current `src/` and `lat.md` (no `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` read). Lens: a prompt-only stance/conduct label changes fairness evidence but never tool payloads or settlement.

**Verdict: PARTIAL — settlement is frozen, fairness evidence producer is missing.** `stancePromptLine` is label-only and reaches only `buildDayPrompt`; no tool payload, alert or settled field carries stance. The earlier finding that the separability verdict was never consumed by a gate is **partially fixed**: `ValidityEvidence.stanceSeparability` and a V1 check now exist — but `buildStanceSeparabilityReport` still has no production caller, so the gate sees `undefined` and passes with "not supplied". `runPersona` still cannot vary only the label.

**Finding count: 3** (1 HIGH, 1 MEDIUM, 1 LOW).

## Evidence legend

- **[source-verified]** — direct read of the cited file/symbol with its live-caller chain.
- **[committed-artifact]** — a committed file such as `docs/reference/scripted-year-baseline.json`; not regenerated this run.
- **[runtime-probed]** — none. `bun` is unavailable (only `node` is present) and a live model provider is not authorized; no `--seed 1` stance sweep was executed.

## Stage documents (one per section 3 stage)

1. [01-stance-contract.md](01-stance-contract.md) — `stancePromptLine` label-only contract.
2. [02-prompt-view.md](02-prompt-view.md) — `buildDayPrompt` injection, canonical state untouched.
3. [03-persona-runs.md](03-persona-runs.md) — `runPersona` stance harness across stances.
4. [04-separability-evidence.md](04-separability-evidence.md) — `buildStanceSeparabilityReport` verdict.
5. [05-tool-payloads.md](05-tool-payloads.md) — byte-identical payloads across stances.
6. [06-settlement.md](06-settlement.md) — cash/NAV/outcome parity.
7. [07-fairness-bundle.md](07-fairness-bundle.md) — stance + verdict in published evidence.
8. [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — fixed-seed stance probe.
9. [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, fixes, now-fixed items.

## Design docs consulted

`README.md`; `lat.md/providers.md` (especially `Fidelity and perturbation`); `lat.md/design-decisions.md` (especially `Evidence over claims`); `lat.md/validity.md`; `lat.md/tools.md`; `lat.md/architecture.md`; `lat.md/tool-catalog.md`; `lat.md/public-api.md`; `lat.md/cli-and-operations.md`; `lat.md/information-programs.md`; `lat.md/weather.md`; `lat.md/marketing-channels.md`; `lat.md/precision-agronomy.md`; `lat.md/community-welfare.md`.

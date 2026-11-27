# Stance-freeze farmer — audit index

Audited: `prompts/extra-prompts/information/11-stance-freeze-farmer.md`. Lens: a prompt-only stance/conduct label changes fairness evidence but never tool payloads or settlement.

**Verdict: PARTIAL.** The label is genuinely prompt-only (`stancePromptLine` → `buildDayPrompt` text only) and settlement is frozen by construction. But the named harness `runPersona` does not exercise the stance prompt line at all, and `buildStanceSeparabilityReport` is only re-exported by `ops-runner.ts` — its `separable` verdict is not consumed by any fairness gate or published bundle, and the 50% threshold is merely computed.

## Evidence legend

- **[source-verified]** — direct file/symbol read with explicit live-caller chain.
- **[runtime-probed]** — none. `bun` unavailable; no live model provider authorized. No `--seed 1` persona sweep was executed.

## Stage documents (one per section 3 stage)

1. [01-stance-contract.md](01-stance-contract.md)
2. [02-prompt-view.md](02-prompt-view.md)
3. [03-persona-runs.md](03-persona-runs.md)
4. [04-separability-evidence.md](04-separability-evidence.md)
5. [05-tool-payloads.md](05-tool-payloads.md)
6. [06-settlement.md](06-settlement.md)
7. [07-fairness-bundle.md](07-fairness-bundle.md)
8. [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
9. [findings-and-fixes.md](findings-and-fixes.md)

## Design docs consulted

`README.md`, `lat.md/providers.md` (Fidelity and perturbation), `lat.md/design-decisions.md` (Evidence over claims), plus `lat.md/architecture.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/public-api.md`, `lat.md/validity.md`, `lat.md/information-programs.md`, `lat.md/weather.md`, `lat.md/precision-agronomy.md`, `lat.md/marketing-channels.md`, `lat.md/cli-and-operations.md`, `lat.md/community-welfare.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` files were read.

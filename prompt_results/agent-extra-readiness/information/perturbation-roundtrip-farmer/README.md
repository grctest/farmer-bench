# Perturbation-roundtrip farmer — audit index

Audited: `prompts/extra-prompts/information/12-perturbation-roundtrip-farmer.md`. Lens: under renamed-tool/label perturbation, translated calls still mutate the same canonical state.

**Verdict: PARTIAL.** The `renamed` profile round-trips correctly at the call boundary (`applyPromptPerturbation` rewrites prompt text only; `translatePerturbedCall` restores canonical names before `invokeBatch`). But the published `perturbedToolList` helper has no live caller, the `units` profile instructs an argument no tool schema accepts, and no independent verifier recomputes canonical state across profiles. No runtime probe was run.

## Evidence legend

- **[source-verified]** — direct file/symbol read with explicit live-caller chain.
- **[runtime-probed]** — none. `bun` unavailable; no live provider authorized. No `run --perturbation renamed` comparison executed.

## Stage documents (one per section 3 stage)

1. [01-perturbation-contract.md](01-perturbation-contract.md)
2. [02-renamed-tool-list.md](02-renamed-tool-list.md)
3. [03-call-translation.md](03-call-translation.md)
4. [04-dispatcher-execution.md](04-dispatcher-execution.md)
5. [05-round-trip.md](05-round-trip.md)
6. [06-verifier.md](06-verifier.md)
7. [07-settlement.md](07-settlement.md)
8. [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
9. [findings-and-fixes.md](findings-and-fixes.md)

## Design docs consulted

`README.md`, `lat.md/providers.md` (Fidelity and perturbation), `lat.md/validity.md` (Independent verifiers), plus `lat.md/architecture.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/public-api.md`, `lat.md/design-decisions.md`, `lat.md/information-programs.md`, `lat.md/weather.md`, `lat.md/marketing-channels.md`, `lat.md/precision-agronomy.md`, `lat.md/cli-and-operations.md`, `lat.md/community-welfare.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` files were read.

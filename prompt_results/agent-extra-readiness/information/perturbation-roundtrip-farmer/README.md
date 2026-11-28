# Perturbation-roundtrip farmer — audit index

Re-run of `prompts/extra-prompts/information/12-perturbation-roundtrip-farmer.md` against current `src/` and `lat.md` (no `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` read). Lens: under renamed-tool/label perturbation, translated calls still mutate the same canonical state.

**Verdict: PARTIAL — name translation is live, but one profile is uncallable and no cross-profile verifier exists.** `applyPromptPerturbation` and `translatePerturbedCall` are string-only and restore canonical names/args through `canonicalToolName`; the `renamed` path reaches `invokeTool`. Three residual gaps remain: the `units` profile tells the model to send an argument key no schema accepts, `ValidityVerifiers` has no cross-profile parity check, and the docs-named `perturbedToolList` is dead code. No prior finding is fixed.

**Finding count: 3** (1 HIGH, 1 MEDIUM, 1 LOW).

## Evidence legend

- **[source-verified]** — direct read of the cited file/symbol with its live-caller chain.
- **[committed-artifact]** — a committed file such as `docs/reference/scripted-year-baseline.json`; not regenerated this run.
- **[runtime-probed]** — none. `bun` is unavailable (only `node` is present) and a live model provider is not authorized; no `--seed 1` baseline-vs-renamed probe was executed.

## Stage documents (one per section 3 stage)

1. [01-perturbation-contract.md](01-perturbation-contract.md) — prompt-only perturbation.
2. [02-renamed-tool-list.md](02-renamed-tool-list.md) — `perturbedToolList` consistency/reversibility.
3. [03-call-translation.md](03-call-translation.md) — `translatePerturbedCall` exact restoration.
4. [04-dispatcher-execution.md](04-dispatcher-execution.md) — canonical call reaching `invokeTool`.
5. [05-round-trip.md](05-round-trip.md) — baseline vs `renamed` state transitions.
6. [06-verifier.md](06-verifier.md) — independent cross-profile verifier.
7. [07-settlement.md](07-settlement.md) — cash/NAV/outcome parity across profiles.
8. [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — fixed-seed round-trip probe.
9. [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes.

## Design docs consulted

`README.md`; `lat.md/providers.md` (especially `Fidelity and perturbation`); `lat.md/validity.md` (especially `Independent verifiers`); `lat.md/tool-domains.md` (especially `Registry groups`, `Argument normalization`); `lat.md/tools.md`; `lat.md/architecture.md`; `lat.md/public-api.md`; `lat.md/cli-and-operations.md`; `lat.md/design-decisions.md`; `lat.md/information-programs.md`; `lat.md/weather.md`; `lat.md/marketing-channels.md`; `lat.md/precision-agronomy.md`; `lat.md/community-welfare.md`.

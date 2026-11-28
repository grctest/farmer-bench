# Registry-visibility farmer — audit index

Re-run of `prompts/extra-prompts/information/13-registry-visibility-farmer.md` against current `src/` and `lat.md` (no `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` read). Lens: phase/state gating hides unusable information tools from the provider while the registry still declares them.

**Verdict: PARTIAL — discovery and gating are consistent through one authority, but two named helpers are misattributed and discovery is prompt-only.** `availableToolsForState` is the single phase/state filter used by text discovery, native schemas and dispatcher admission; `get_info_network` and `scout_field_visit` are declared for all phases with no gating flags and return real envelopes. Three residual gaps remain: `canonicalToolCode` is a result-code (not tool-name) resolver, `providerVisibleTools` is not phase/state aware, and `Available tools:` is absent from `get_observation`. No prior finding is fixed.

**Finding count: 3** (2 MEDIUM, 1 LOW).

## Evidence legend

- **[source-verified]** — direct read of the cited file/symbol with its live-caller chain.
- **[committed-artifact]** — a committed file such as `docs/reference/scripted-year-baseline.json`; not regenerated this run.
- **[runtime-probed]** — none. `bun` is unavailable (only `node` is present) and a live model provider is not authorized; no `--seed 1` discovery probe was executed. Earlier probe artifacts in this folder were stale and have been removed rather than cited.

## Stage documents (one per section 3 stage)

1. [01-registry-declaration.md](01-registry-declaration.md) — `TOOL_REGISTRY` declaration of info tools.
2. [02-state-gating.md](02-state-gating.md) — `availableToolsForState` phase/state filter.
3. [03-provider-view.md](03-provider-view.md) — `providerVisibleTools` behaviour.
4. [04-discovery.md](04-discovery.md) — `Available tools:` line and native schemas.
5. [05-invocation.md](05-invocation.md) — listed info tools reaching `invokeTool` with `ok`.
6. [06-canonical-alias.md](06-canonical-alias.md) — `canonicalToolCode` alias authority.
7. [07-phase-transition.md](07-phase-transition.md) — tools becoming callable as phases open.
8. [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — fixed-seed visibility evidence.
9. [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes.

## Design docs consulted

`README.md`; `lat.md/tool-domains.md` (especially `Registry groups`, `Argument normalization`, `Result codes`); `lat.md/public-api.md` (especially `Tool envelopes`); `lat.md/cli-and-operations.md` (especially `Command surface`); `lat.md/tools.md`; `lat.md/architecture.md`; `lat.md/validity.md`; `lat.md/design-decisions.md`; `lat.md/information-programs.md`; `lat.md/weather.md`; `lat.md/marketing-channels.md`; `lat.md/precision-agronomy.md`; `lat.md/community-welfare.md`.

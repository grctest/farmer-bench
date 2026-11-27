# Registry-visibility farmer — audit index

Audited: `prompts/extra-prompts/information/13-registry-visibility-farmer.md`. Lens: phase/state gating hides unusable info tools from the provider while the registry still declares them.

**Verdict: MOSTLY PASSES for the named info tools; contract naming defects remain.** `get_info_network` and `scout_field_visit` are declared phase `'*'` with no gating predicates, are advertised through the same phase/state gate the dispatcher enforces, and return real `ok` envelopes. The suspected "advertised-but-uncallable or callable-but-undiscoverable" seam is not present for those two tools. However `canonicalToolCode` is an *error-code* alias resolver (not a tool-name resolver), `providerVisibleTools()` applies no phase/state gating, and the `Available tools:` discovery line is prompt-only.

## Evidence legend

- **[source-verified]** — direct file/symbol read with explicit live-caller chain.
- **[runtime-probed]** — none. `bun` unavailable; no live provider authorized. No `--seed 1` discovery probe was executed.

## Stage documents (one per section 3 stage)

1. [01-registry-declaration.md](01-registry-declaration.md)
2. [02-state-gating.md](02-state-gating.md)
3. [03-provider-view.md](03-provider-view.md)
4. [04-discovery.md](04-discovery.md)
5. [05-invocation.md](05-invocation.md)
6. [06-canonical-alias.md](06-canonical-alias.md)
7. [07-phase-transition.md](07-phase-transition.md)
8. [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
9. [findings-and-fixes.md](findings-and-fixes.md)

## Design docs consulted

`README.md`, `lat.md/tool-domains.md` (Registry groups), `lat.md/public-api.md` (Tool envelopes), `lat.md/cli-and-operations.md` (Command surface), plus `lat.md/architecture.md`, `lat.md/tools.md`, `lat.md/tool-catalog.md`, `lat.md/providers.md`, `lat.md/design-decisions.md`, `lat.md/validity.md`, `lat.md/information-programs.md`, `lat.md/weather.md`, `lat.md/precision-agronomy.md`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` files were read.

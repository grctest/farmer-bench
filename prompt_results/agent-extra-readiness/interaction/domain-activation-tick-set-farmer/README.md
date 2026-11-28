# Domain-activation tick-set — readiness audit index

Scope: **adding an enterprise changes domains but never the tick-system set**, through public tools in a fixed-seed `--seed 1` season.

## Evidence convention (re-audit 2026-11-28)

- **[source-verified]** — direct read of current `src/`, live-caller chain named.
- **[runtime-probed]** — Node 26 `--experimental-strip-types` helper probe at seed 1 (commands in stage docs).
- **[committed-artifact]** — `git blame`/commit id for a gap that was closed.
- `probes/` contains an **archived 2022-11-22 probe run**; it is not used as evidence in this re-audit. No full dispatcher 365-day run (`bun` unavailable).

## Stage documents

1. [Orientation](01-orientation.md) — active domains and activation tools in observation.
2. [Domain derivation](02-domain-derivation.md) — `activeDomains` from live state.
3. [Capability validation](03-capability-validation.md) — `assertDomainCapabilities` gate.
4. [Enterprise addition](04-enterprise-addition.md) — `buy_livestock`, `manage_bees`, `buy_machine`.
5. [System-set construction](05-system-set-construction.md) — `createStandardSystems`/`standardSystemNames`.
6. [Tick-set assertion](06-tick-set-assertion.md) — `assertSameSystemSet` on live ticks.
7. [Comparability](07-comparability.md) — deterministic pivot under enlarged domain set.
8. [Evidence and settlement](08-evidence-and-settlement.md) — final verdict.
9. [Findings and fixes](findings-and-fixes.md) — severity-ranked, with now-fixed items.

## Verdict

**Core claim holds; two live gaps remain.** Domains derive purely from state presence, the canonical system set is static, and `assertSameSystemSet` runs on live ticks. `buildObservation` now publishes `capabilities` (commit `b22a8a34`), partially closing the observability gap, but still not the tick-system set. `assertDomainCapabilities` is a live but tautological gate: its `enabled`/`present` predicates are equivalent, so it cannot fail for any state that produced the domain list.

## Design grounding

Read all non-test `lat.md/*.md` plus root `README.md`; anchors `lat.md/state-model.md#Active domains`, `lat.md/simulation.md#Tick ordering`, `lat.md/architecture.md#Rulesets and comparability`, `lat.md/catalog-domains.md`.

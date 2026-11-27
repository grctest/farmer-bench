# Domain-activation tick-set farmer — readiness audit index

Scope: one narrow systems lens — **adding an enterprise grows the active-domain set from state presence but must never change the fixed tick-system set.**

## Evidence convention

All claims are **source-verified** with exact file/symbol and live-caller chains. **No runtime probe was run** (`bun` unavailable in this shell), so no `--seed 1` before/after observation is claimed.

## Stage documents

1. [Orientation](01-orientation.md) — are active domains and enabling tools visible to the agent?
2. [Domain derivation](02-domain-derivation.md) — how `activeDomains` derives from state and grows.
3. [Capability validation](03-capability-validation.md) — `assertDomainCapabilities` live callers and gate strength.
4. [Enterprise addition](04-enterprise-addition.md) — `buy_livestock`, `manage_bees establish`, `buy_machine` mutations.
5. [System-set construction](05-system-set-construction.md) — `createStandardSystems`/`standardSystemNames` invariance.
6. [Tick-set assertion](06-tick-set-assertion.md) — `assertSameSystemSet` on the live tick path.
7. [Comparability](07-comparability.md) — same-ruleset determinism with enlarged domains.
8. [Evidence and settlement](08-evidence-and-settlement.md) — final verdict.

## Verdict

**The central promise holds in source:** domains derive from state presence and grow through public tools, while the tick-system set is captured from catalog options at session creation and asserted unchanged on every phase advance. The weak points are that the capability "gate" is a tautology that cannot fail and the agent cannot see the tick-system set at all.

## Top findings

See [findings-and-fixes.md](findings-and-fixes.md): F1 Medium (`assertDomainCapabilities` cannot fail), F2 Medium (no agent-visible system set), F3 Low (`expectedSystems` frozen at session creation).

## Design grounding

Read all non-test `lat.md/*.md` plus root `README.md`; anchors `lat.md/state-model.md#Active domains`, `lat.md/simulation.md#Tick ordering`, `lat.md/architecture.md#Rulesets and comparability`, `lat.md/catalog-domains.md`.

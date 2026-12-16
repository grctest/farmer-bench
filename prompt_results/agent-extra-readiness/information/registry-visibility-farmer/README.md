# Registry-visibility farmer — agent-readiness audit

Lens: phase/state gating hides unusable information tools from the provider while the registry still declares them. Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Discovery and dispatch share one authority (`availableToolsForState`), info reads return real envelopes, and name aliases resolve through `findTool`. But the advertised list is phase-filtered only, not night-filtered, so mutation tools declared phase `*` (`get_advice`, `attend_event`, `scout_field_visit`) stay advertised while the night gate (and zero round budget) refuses them.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Registry declaration | [01-registry-declaration.md](01-registry-declaration.md) | Info tools are registered once with explicit phases. |
| 2 | State gating | [02-state-gating.md](02-state-gating.md) | Phase + `available` + prerequisite + livestock + external-labour filters. |
| 3 | Provider view | [03-provider-view.md](03-provider-view.md) | `providerVisibleTools` hides only placeholders/unsafe tools. |
| 4 | Discovery | [04-discovery.md](04-discovery.md) | Prompt list and native schemas derive from the session's available set. |
| 5 | Invocation | [05-invocation.md](05-invocation.md) | Listed tools reach `invokeTool`; `get_info_network` returns `OK` in every phase. |
| 6 | Canonical alias | [06-canonical-alias.md](06-canonical-alias.md) | `canonicalToolCode` normalizes error codes; `resolveToolName` normalizes names. |
| 7 | Phase transition | [07-phase-transition.md](07-phase-transition.md) | Phase key is part of the tool-name cache; night still advertises mutations. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Info reads are useful; no committed discovery-parity artifact. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none; no targeted test was indispensable); **historical** = CHANGELOG/lat.md past change.

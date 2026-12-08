# Registry-visibility farmer

Audit of the narrow lens: **phase/state gating hides unusable information tools from the provider while the registry still declares them**. Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime status: **not re-probed**.

## Overall verdict

**Partially functional.** For the named information tools the loop is consistent: `get_info_network` and `scout_field_visit` are registered with `phase: '*'`, have no `available` gate, are non-placeholder, and `invokeTool` admits exactly the tools in `availableToolsForSession`, so an advertised info tool is callable and a callable one is advertised. The weaker points are documentation/wiring: `providerVisibleTools` is described as the provider-hiding mechanism but is only consumed by validity evidence, and `canonicalToolCode` is a result-code normalizer, not a tool-name alias resolver.

- Enhanced verdict: Partially functional -> **Partially functional** (unchanged for the info-tool lens), with one new High finding outside it: the declared allowlist (`providerVisibleTools`) omits the seven alias names that `exportToolSchemas` exposes, so the mandatory V9 tool-boundary gate cannot pass (NEW-01). Enhancement pass: 4 confirmed, 0 corrected, 0 invalidated, 1 new.

## Technical vs economic result

- Technical: discovery/dispatch gating **passes** for the two info tools; two low-severity consistency gaps remain.
- Economic: `scout_field_visit` really spends cash and owner hours and appends history, so info gathering has a real cost/benefit tradeoff. Not re-probed at runtime.

## Stage documents

| Stage | Document | Result |
| --- | --- | --- |
| 1 | [stage-1-registry-declaration.md](./stage-1-registry-declaration.md) | Info tools declared `'*'`, ungated. |
| 2 | [stage-2-state-gating.md](./stage-2-state-gating.md) | No gate hides them. |
| 3 | [stage-3-provider-view.md](./stage-3-provider-view.md) | Provider view built elsewhere; doc/wiring gap. |
| 4 | [stage-4-discovery.md](./stage-4-discovery.md) | Text line and native schemas from the same set; 200-name cap. |
| 5 | [stage-5-invocation.md](./stage-5-invocation.md) | Real `ok` envelopes. |
| 6 | [stage-6-canonical-alias.md](./stage-6-canonical-alias.md) | `canonicalToolCode` is for result codes. |
| 7 | [stage-7-phase-transition.md](./stage-7-phase-transition.md) | No stale lock for `'*'` tools. |
| 8 | [stage-8-evidence-settlement.md](./stage-8-evidence-settlement.md) | Scouting mutates state; runtime evidence absent. |

See [findings-and-fixes.md](./findings-and-fixes.md) and [verification.md](./verification.md).

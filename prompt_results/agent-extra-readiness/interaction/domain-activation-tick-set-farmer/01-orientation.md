# Stage 1 — Orientation

**Question (prompt §3.1):** do observation tools surface the current active
domains and the enterprise activations available to the agent before it acts?

## What the design says

- `lat.md/tools#Agent tools#Observations` — `buildObservation` projects farm
  truth "without leaking internal or operator-only state", including a bounded
  `opportunities` list and a 14-day cash runway; a `readiness`/`pendingInputs`
  view grounds the agent.
- `lat.md/tool-catalog#Tool catalog#Info, compliance, and systems` —
  `get_profit_levers` publishes the full validated lever list with prerequisite
  tools.
- `lat.md/state-model#State model#Active domains` — `domainCapabilityMap`
  reports `enabled` and `present` so an agent can distinguish intentionally
  absent state from misconfigured state.
- `lat.md/simulation#Simulation core#Tick ordering` — the canonical system set
  is one frozen list; observation is a reporting pass, never a tick system.

## What actually happens (source-verified)

`get_observation` lands in
`src/farmbench/tools/registry/observe.ts#observeToolEntries` and calls
`buildObservation`. In `src/farmbench/engine/observe.ts#buildObservation` the
returned object carries all three fields the persona needs:

```
domains: activeDomains(state),                    // observe.ts:4367
capabilities: domainCapabilityMap(state),         // observe.ts:4368
systems: options.systemNames ?? observedSystemNames(state), // observe.ts:4369
```

The dispatcher supplies the canonical fixed set:
`src/farmbench/runner/dispatcher.ts#invokeToolCore` builds `toolContext` with
`systemNames: session.expectedSystems` (dispatcher.ts:1545), and `session.expectedSystems`
is computed once at `createSession` as
`standardSystemNames(systemOptions)` (dispatcher.ts:466-467). So **in the agent's
real `get_observation` path the `systems` field is fixed for the whole season**,
independent of any domain activation. `providers/prompt.ts:531` does the same for
the prompt-view observation.

`domains` and `capabilities` are recomputed from live state on every observation,
so the agent can see the domain set grow after an activation. `domains` is a
plain `readonly string[]` (`active-domains.ts#activeDomains`), and
`capabilities` is a `DomainCapability[]` with `domain`, `enabled`, `present`,
`note` (`active-domains.ts#domainCapabilityMap`): neither row names the enabling
purchase tool.

**Activation tools are exposed and reachable.** `buy_livestock`
(`livestock/livestock.ts:106-149`), `manage_bees`
(`livestock/apiary.ts:42-54`) and `buy_machine`
(`registry/machinery.ts:828-836`) have no `available`/`prerequisite` gate, so
`src/farmbench/tools/registry.ts#availableToolsForState` (registry.ts:1053-1088)
keeps them callable in M/A/E from day 1. The `LIVESTOCK_ONLY_TOOLS` gate at
registry.ts:1041-1051 hides nine *post-activation* verbs until a herd exists;
that is correct and does not block activation itself.

**Discoverability gap.** `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`
advertises `bootstrap_herd` (`tool: 'buy_livestock'`, line 227-231) and
`bootstrap_machine` (`tool: 'buy_machine'`, line 245-249), both gated on
`state.finance.cashCents > 0` (`opportunityAvailable`, line 593-600). There is
**no `bootstrap_bees` lever**: the only bee lever is `bees`, gated on
`state.apiary.length > 0` (line 561-562), so it is hidden precisely before the
enterprise exists. The agent must discover `manage_bees action=establish` from
the raw tool list (its description at apiary.ts:51 does mention "establish
colonies") or from rejection hints such as `USE_APIARY_TOOL` /
`manage_bees action=establish`
(`registry-livestock-sales.ts#buyLivestock`, lines 1828-1836;
`livestock/bees.ts:46`).

## Verdict

- **Works:** `domains`, `capabilities`, and a **fixed** `systems` list are all in
  the agent's observation; activation tools are registered and ungated.
- **Gap (Low):** no observation/opportunity hint for establishing bees before
  the apiary exists; `domains` carries no enabling-tool mapping.

**Fix (F7/F8):** add a `bootstrap_bees` opportunity with `tool: 'manage_bees'`
and a `requires: 'cash for a hive'`/label naming `action: establish`, gated on
cash like the other bootstrap levers; and add an `enablingTool` (or
`activationTool`) field to the capability rows / `domains` view so a text-only
agent can map an inactive domain to the tool that activates it.

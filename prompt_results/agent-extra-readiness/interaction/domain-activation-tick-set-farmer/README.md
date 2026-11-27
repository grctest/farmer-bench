# Domain-activation tick-set farmer — readiness audit index

Scope: one narrow systems lens — **does adding an enterprise grow the active-domain set while the tick-system set stays fixed, live, observable and correct through a 365-day season?** The audit adopts a seed-1 agent persona, drives three real enterprise purchases through the public dispatcher, activates mid-season at day 181, compares against a never-activated baseline, and advances a full 1460-tick year. It does not audit broad profitability, livestock husbandry, marketing, or farmer home life.

## Probe setup

All observed results were produced by running the repository through its public tool surface (`createRun` → `createSession` → `invokeTool`) with the working Bun at `/workspace/.tools/bun`. No live model provider was invoked. Each probe used a unique `FARMBENCH_DATA_DIR`. Because another process was concurrently editing `src/`, the tree was mirrored to `/tmp/opencode/probe-interaction-01/mirror` (node_modules symlinked) and every probe was executed there; the live tree was re-verified file-for-file against the mirror for the four audited symbols (`active-domains.ts`, `systems.ts`, `tick.ts`, `events.ts`) before writing. No `src/` file was edited by this audit.

| Probe | Command | Observed |
|---|---|---|
| Environment | `bun --version` | `1.4.4` |
| Smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases, no scoring |
| Baseline CLI year | `bun run farmbench run --seed 1` | 1460 ticks, `finalHash 5be0f980…`, `navCents 20052656` |
| Main probe | `bun probes/probe.ts` (mirror, data dir `data2`) | opening domains `[farm,livestock,machinery,storage]`; `buy_livestock` OK but domains unchanged; `manage_bees establish` OK → `+apiary,+bees`; `buy_machine` OK but domains unchanged; system set identical at all checkpoints; `assertSameSystemSet` never throws |
| Full-year probe | same probe, `advance_one_day` ×365 | 1460 ticks, domains and system set unchanged start/mid/end, cash 9,165,000 → 8,404,435 |
| Mid-season probe | `bun probes/probe-midseason.ts` (mirror, data dir `data3`) | bee activation at day 181 grows domains, system set equal pre/post and equal to baseline at end; colony `placementConfigured:false` |
| Determinism | `pivotRun('1',×2)` in main probe | baseline and pivot hashes repeat bit-identically; clocks identical |
| Capability gate | `assertDomainCapabilities` on opening / after activation / end | never throws; `domainCapabilityMap` shows `enabled===present` after activation |
| Framework fix (transient) | live `bun run farmbench run --seed 1` re-run | a concurrent edit added `state.runConfig?.enabledExtremePack` in `events.ts`; plain `createRun({seed})` ticks then completed. Not an audit finding. |

Probe scripts and captured JSON are in [`probes/`](probes/) for reproduction.

## Stage documents

1. [Orientation](01-orientation.md) — what the agent can see about active domains and enabling activation tools before acting.
2. [Domain derivation](02-domain-derivation.md) — how `activeDomains` is derived from state and what actually grows it.
3. [Capability validation](03-capability-validation.md) — `assertDomainCapabilities`, the capability map, and whether the gate enforces anything.
4. [Enterprise addition](04-enterprise-addition.md) — three concrete purchases, their state/ledger effects, and domain growth.
5. [System-set construction](05-system-set-construction.md) — `createStandardSystems` / `standardSystemNames` invariance.
6. [Tick-set assertion](06-tick-set-assertion.md) — the live `assertSameSystemSet` caller chain on real ticks.
7. [Comparability](07-comparability.md) — deterministic, comparable pivot runs under the same ruleset.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence and whether the capability check is cosmetic.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — `assertDomainCapabilities` is a no-op gate: `enabled && !present` is unsatisfiable because both sides derive from the same state presence; it never throws in any probe (live callers in `facade.ts`).
2. **Medium** — the opportunity guidance hides `manage_bees` until an apiary already exists (`profit-opportunities.ts#visibleProfitOpportunities`), so the only domain-growing activation is undiscoverable at orientation.
3. **Medium** — the canonical opening already activates livestock, machinery and storage, so `buy_livestock` and `buy_machine` do not grow the observed domain set; only apiary/bees does.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/state-model.md#Active domains`, `lat.md/simulation.md#Tick ordering`, `lat.md/architecture.md#Rulesets and comparability`, `lat.md/design-decisions.md#Comparability contracts`, `lat.md/catalog-domains.md`, `lat.md/tools.md#Agent tools`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Field and animals`, `lat.md/agent-readiness.md#Adaptive strategy-switching farmer`.

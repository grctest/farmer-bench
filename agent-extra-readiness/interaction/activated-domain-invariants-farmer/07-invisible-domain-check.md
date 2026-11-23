# Stage 7 — Invisible-domain check

## Question

Is any active domain stored in state but invisible to the agent (observation/opportunities) or to the clock (night automations)?

## Intended contract (docs)

`lat.md/state-model.md#Active domains` (lines 31–35) ties activation to state presence and capability reporting. `lat.md/tools.md#Observations` (lines 19–24) promises that observations expose farm truth to the agent. The audit lens treats a published helper with no caller, an advisory-only record, or a metric that cannot change a decision as a finding.

## What works

- The domain list itself is never hidden: `src/farmbench/engine/observe.ts#buildObservation:1223` publishes `domains: activeDomains(state)`, and the probe confirmed `obsDomains === activeDomains` after each activation. A domain cannot be entirely absent from the agent's view.
- `src/farmbench/engine/observe.ts:1987-1995` raises a high-severity alert if a domain is enabled but not configured (`domainCapabilityMap` mismatch), so misconfiguration is visible.

## What is broken or missing for an AI agent

- **Manure is invisible to the opportunity surface even when active.** Engine-injected MMP → `activeDomains` contains `manure`, `invariantOk: true`, but `injectedHasManureOpportunity: false` and the full `get_profit_levers` list has no manure id. The agent sees the string `manure` in `domains` and nothing it can call to act on it.
- **Apiary/bees and aquaculture are invisible to the clock.** With those domains active, `noSetupExecutions: []`; with all rule kinds and affordable assets installed, executions reference only ventilation/feed/scraper/irrigation. No execution names a colony or pond.
- **Machinery and storage are invisible as opportunities.** Both levers sit at relevance 0 by default, so the 8-slot observation never shows them; buying another machine/structure left `obsTop8` unchanged. The agent has no signal that expanding those domains unlocks capacity/drying.
- **Nothing in the observation distinguishes these cases.** `observationKeys` contains no coverage field and `observationHasNightStatus: false`. `domainCapabilityMap` only fires on `enabled && !present`; a present-but-uncovered domain produces no alert. An invisible domain is therefore undetectable by the agent from its status view.
- **Published alias without a live caller.** `src/farmbench/engine/active-domains.ts#activeEnterpriseDomains:38` is exported but has no `src/` caller (only its own definition matched a repository-wide search). It is a published helper with no live consumer — a low-severity instance of the exact defect class the prompt calls out.

## Fix

1. Implement the `domainCoverage` observation view and `get_domain_coverage` tool from stage 1, with one alert per active domain missing an opportunity or night effect.
2. Remove `activeEnterpriseDomains` or route `availableToolsForState`/`buildObservation` through it so the alias has a live caller.
3. Add a `test/unit` probe (fixed seed 1) asserting that for each active domain there is ≥1 opportunity id and ≥1 declared night-effect kind; fail closed until the stage-4/5 fixes land.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:1223,1987-1995`; `src/farmbench/engine/active-domains.ts#activeEnterpriseDomains:38`; `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES:16-307`; `src/farmbench/engine/automation.ts#runNightAutomations:59-281`; probes `probe-manure-observe.json` (`observationKeys`, `observationHasNightStatus`, `injectedHasManureOpportunity`, `nightExecutions`), `probe-night.json` (`noSetupExecutions`, `withAssetsExecutions`), `probe-activation.json` (`snapshots[].obsTop8`).

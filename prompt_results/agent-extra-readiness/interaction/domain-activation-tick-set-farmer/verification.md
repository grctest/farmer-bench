# Verification

## Fixed setup

- Seed: 42 (prompt persona uses `--seed 1`; the brief fixes 42)
- Ruleset: current, `realism_v1`
- Opening scenario: `standard diversified farm`
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized; no `bun test`,
  model provider, or lat CLI)

## What was verified

- Active-domain derivation is state-presence based and recomputed per call
  (`active-domains.ts:11-35`).
- Domain list and capability report are published in the observation
  (`observe.ts:3240-3241`).
- Tool gating uses `hasDomain` (`registry.ts:757-762`; `dispatcher.ts:1175-1194`).
- Tick systems are assembled from catalog options, not active domains
  (`systems.ts:142-231`), and both dispatcher and facade supply the expected
  name list (`dispatcher.ts:434-435`; `facade.ts:323-332`).
- `assertSameSystemSet` is invoked on the live `runTick` path
  (`tick.ts:94-96`, `:127-141`).
- `assertDomainCapabilities` has live callers (`facade.ts:220`, `:280`, `:338`)
  but is tautological (`active-domains.ts:52-118`).

## What was not verified

- No runtime season was executed, so "domains grow while the system set stays
  fixed over 365 days" is source-verified only, not observed.
- Economic profitability is out of scope for this lens.
- No dispatcher probe was authorized, so no `--seed 1` observed result is
  claimed.

## Search queries used

- `rg "assertDomainCapabilities|createStandardSystems|standardSystemNames|assertSameSystemSet" src/farmbench`
- `rg "activeDomains|hasDomain|domainCapability|activeEnterpriseDomains" src/farmbench`
- `rg "prerequisite: '(bees|apiary|machinery|storage|manure|aquaculture|farm|livestock)'" src/farmbench/tools`
- `rg "buy_livestock|buy_machine|manage_bees" src/farmbench/tools`

## Evidence summary

Source-verified: 5 findings (1 Medium, 4 Low). No Critical/High.
The central invariance contract is fully functional; only the capability gate
is not effective.

## Enhancement pass

Re-verified against the current tree:

- `activeDomains`/`hasDomain` still derive from state presence
  (`active-domains.ts:6-35`).
- `domainCapabilityMap` rows still make `enabled` imply `present`
  (`active-domains.ts:49-106`), so `assertDomainCapabilities`
  (`:110-118`) still cannot throw; call sites remain `facade.ts:220`, `:280`,
  `:338`.
- `activeEnterpriseDomains` is still defined and unused
  (`active-domains.ts:38`).
- The only tool prerequisite field value remains `livestock`
  (`registry-types.ts:64`; gating at `tools/registry.ts:757-762`).
- `observe.ts:3240-3241` still publishes `domains` and `capabilities`.

Queries/reads used: grep `activeEnterpriseDomains`, `assertDomainCapabilities`,
`prerequisite`, `capabilities:|domains:` over `src/farmbench`; reads of
`engine/active-domains.ts`, `engine/tick.ts`, `engine/systems.ts`,
`tools/registry.ts`.

Could not re-verify: a 365-day fixed-seed season (no dispatcher probe
authorized; runtime not re-probed).

Evidence-class summary: all enhancement claims **source-verified**; none
runtime-probed. Counts: confirmed 4, corrected 1 (F01-4 scope),
invalidated 0, new 0.

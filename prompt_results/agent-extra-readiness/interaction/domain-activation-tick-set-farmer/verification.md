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

# Verification - domain-activation tick-set farmer

## Fixed setup

- Project: `/workspace/farmer-bench`, current working tree.
- Ruleset: the single forced ruleset (`realism_v1`,
  `src/farmbench/engine/run-config.ts#resolveRunConfig`).
- Opening scenario: canonical `standard` (`src/farmbench/engine/state/opening-scenarios.ts:23`).
- Seed and horizon for any future probe: `--seed 1`, 365 days / 1,460 ticks.
- Runtime: **not re-probed**. No app, dispatcher probe, model provider or test
  suite was run; the batch rules forbid the full check chain and no probe was
  authorized.

## Verified (source-verified)

| Claim | Evidence |
|---|---|
| Domains derive from state presence, not config | `src/farmbench/engine/active-domains.ts:11-35` |
| Apiary activation publishes `apiary` and `bees` together | `active-domains.ts:16-18` |
| Capability map and assertion | `active-domains.ts:49-107`, `:110-118` |
| Assertion is tautological | `active-domains.ts:26-27` vs `:83-84`; `:31` vs `:90`; `:52-53` vs `:58` |
| Assertion live callers | `src/farmbench/engine/facade.ts:220`, `:280`, `:338` |
| Tick set keyed only on options | `src/farmbench/engine/systems.ts:142-160`, `:163-231` |
| Aquaculture slot unconditional but inert without ponds | `systems.ts:199`; `src/farmbench/engine/animal-enterprises.ts:807-818` |
| Session assembles systems and expected set once | `src/farmbench/runner/dispatcher.ts:445-446` |
| Exact-set assertion on the live tick | `src/farmbench/engine/tick.ts:94-96`, `:127-141`; `src/farmbench/runner/phase-advance.ts:116`; `facade.ts:344` |
| Observation publishes domains/capabilities | `src/farmbench/engine/observe.ts:3668-3669` |
| Observation `systems` is domain-derived | `observe.ts:3120-3128`, `:3670` |
| `systemNames` option has no caller | grep over `src/`: only `observe.ts:724`, `:2901`, `:3670` |
| Purchase tools are ungated enabling tools | `src/farmbench/tools/livestock/livestock.ts:106`; `src/farmbench/tools/livestock/apiary.ts:42-58` |
| Activation from real state writes | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1854`; `src/farmbench/tools/livestock/registry-livestock-bees.ts:273-345`; `src/farmbench/engine/equipment-acquisition.ts:53-79`; `src/farmbench/engine/animal-enterprises.ts:1098`; `src/farmbench/tools/registry/compliance.ts:65`, `:503-509` |
| Only `livestock` gates tools by domain | grep `prerequisite:` under `src/farmbench/tools` |
| `activeEnterpriseDomains` is uncalled | grep over `src/`, `tests/` |

## Not verified

- A full 365-day pivot run and end-of-year NAV (needs a dispatcher probe).
- Bit-identical replay hashes before/after an enterprise addition.
- That establishing an apiary is profitable, or that any purchase is.
- Golden/reference hashes for post-pivot state.
- Any runtime value of `get_observation.systems` (the finding is source-level).

## Queries used

```
rg "assertDomainCapabilities|activeDomains\(|domainCapabilityMap|hasDomain|activeEnterpriseDomains" src tests
rg "standardSystemNames|createStandardSystems|assertSameSystemSet|expectedSystems" src tests
rg "systemNames" src tests
rg "prerequisite:" src/farmbench/tools
rg "initialFiledAt|manureManagementPlan" src/farmbench
rg "establish" src/farmbench/tools/livestock/registry-livestock-bees.ts
```

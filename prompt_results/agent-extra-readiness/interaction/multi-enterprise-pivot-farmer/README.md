# Multi-enterprise pivot farmer - audit index

Prompt: `prompts/extra-prompts/interaction/08-multi-enterprise-pivot-farmer.md`
Project: FarmBench at `/workspace/farmer-bench`
Lens: a seeded pivot into livestock, bees, machinery and land grows active
domains without changing the tick-system set or invalidating the farm plan.
Audit mode: source-only (no dispatcher probe, no live provider, no full test suite).

## Verdict

**PARTIAL PASS - the pivot tools and plan re-baseline are live, and the
tick-system set is invariant, but the active-domain projection does not reflect
the pivot the lens names.**

All four pivot tools (`buy_livestock`, `manage_bees` establish, `buy_machine`,
`buy_land`) are registered, ungated, routed to real handlers that mutate state
and post ledger entries. The tick-system set cannot change across a pivot: it
is assembled once per session from catalog options and asserted exact on every
tick. The farm-plan path persists a real baseline and an `amend: true`
amendment supersedes it cleanly.

The gap is the domain surface: of the four legs, only the bee pivot can grow
`activeDomains`, because the opening farm already has livestock, machinery and
structures, and there is no `land` domain at all. The `bees` domain appears in
`activeDomains` but has no `domainCapabilityMap` entry. Worse for observability,
the agent-visible `Observation.systems` list is derived from state presence
rather than the assembled tick set, so the bee pivot makes it *look* as if the
system set changed when it did not.

Severity counts: 0 Critical, 0 High, 2 Medium, 5 Low.

## Economic result

Not a profitability audit. A pivot's economics (purchase cost, financing,
starter feed, hive value, land price, delivery lead time) are real ledger
postings, but whether the pivot pays off over a season was not assessed. No
model-provider run was made.

## Technical result (short form)

- Domains: `src/farmbench/engine/active-domains.ts:11-37` (`activeDomains`),
  `49-108` (`domainCapabilityMap`), `110-118` (`assertDomainCapabilities`).
  Live callers: `src/farmbench/tools/registry.ts:967`, `974`;
  `src/farmbench/runner/dispatcher.ts:1188`;
  `src/farmbench/engine/observe.ts:3668-3669`;
  `src/farmbench/engine/facade.ts:220`, `280`, `338`.
- Pivot handlers: `tools/livestock/registry-livestock.ts:3437`;
  `tools/livestock/registry-livestock-bees.ts:250-345`;
  `tools/registry/machinery.ts:848-1220`;
  `tools/registry/leases.ts:788-1030`.
- System-set invariance: `src/farmbench/engine/tick.ts:94-96`, `127-141`;
  expected set built once at `src/farmbench/runner/dispatcher.ts:445-446`;
  driven at `src/farmbench/runner/phase-advance.ts:116`.
- Plan baseline: `src/farmbench/engine/farm-plan.ts:94-157`; tool
  `src/farmbench/tools/registry/farm-plan.ts:22-59`; resolver
  `farm-plan.ts:204-224`.
- Observation system list: `src/farmbench/engine/observe.ts:3120-3132`,
  `3670`; unused override at `2901`, `724-726`.

## Evidence basis

- source-verified: every finding cites `file:symbol` with its live-caller
  chain. That is the prompt's first evidence option.
- runtime-probed: none. Batch rules forbid running the app, dispatcher probes
  or the full check chain, so runtime behaviour is marked "not re-probed".
  Fixed setup for any future probe: `--seed 1`, standard realism ruleset,
  standard diversified opening farm, 365 days, the four pivot calls in stage 3,
  then `get_observation` and `get_farm_plan_status`.
- historical: prior reports in this folder were not copied.

## Documents

| File | Covers | Prompt stage |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Domains, capabilities, plan visible before the pivot | 1 |
| [02-plan-baseline.md](02-plan-baseline.md) | First plan persists as a queryable baseline | 2 |
| [03-pivot-via-real-tools.md](03-pivot-via-real-tools.md) | Four concrete tools routed and mutating | 3 |
| [04-domain-growth.md](04-domain-growth.md) | `activeDomains`/`domainCapabilityMap` after the pivot | 4 |
| [05-system-set-invariance.md](05-system-set-invariance.md) | `assertSameSystemSet` across the pivot | 5 |
| [06-state-validity.md](06-state-validity.md) | Post-pivot invariants and partial fields | 6 |
| [07-rebaselining.md](07-rebaselining.md) | Second same-year plan supersedes the first | 7 |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Probe evidence, or cosmetic pivot? | 8 |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings, exact fixes, regressions | all |
| [verification.md](verification.md) | What was read, what was not run | - |

# Multi-enterprise pivot - agent-readiness audit

Lens: a seeded pivot into livestock, bees, machinery and land grows active
domains without changing the tick-system set or invalidating the farm plan.
Persona: an AI agent on a fixed-seed (`--seed 1`) season files a whole-farm
plan, buys a herd, establishes bees, buys a machine and land, then re-files the
plan and queries it.

**Verdict: READY-WITH-GAPS.** Every pivot tool is live and domain growth is
state-derived; the system set is fixed for a catalog; the invariant hub runs at
Night. Re-baselining works but only with an explicit `amend: true`, and nothing
records the plan-to-pivot relationship automatically.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Domains, capabilities, plan all observable. |
| 2 | Plan baseline | [02-plan-baseline.md](02-plan-baseline.md) | One plan per year, queryable. |
| 3 | Pivot via real tools | [03-pivot-via-real-tools.md](03-pivot-via-real-tools.md) | Four concrete registered tools. |
| 4 | Domain growth | [04-domain-growth.md](04-domain-growth.md) | Derived from the state each purchase writes. |
| 5 | System-set invariance | [05-system-set-invariance.md](05-system-set-invariance.md) | Catalog-driven, asserted per tick. |
| 6 | State validity | [06-state-validity.md](06-state-validity.md) | Hub runs at Night close. |
| 7 | Re-baselining | [07-re-baselining.md](07-re-baselining.md) | Needs `amend: true`; supersedes link. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Two plans persisted; no pivot artifact. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.

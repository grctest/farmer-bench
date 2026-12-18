# Multi-enterprise pivot farmer — agentic-readiness audit

**Lens:** a seeded mid-season pivot into livestock, bees, machinery and land grows
active domains, leaves the tick-system set fixed, and re-baselines the whole-farm
plan — traced end-to-end through the public tool surface.

**Persona:** an AI agent on a fixed-seed (`--seed 1`) 365-day season. It files a
whole-farm plan, then pivots through `buy_livestock`, `manage_bees` (`establish`),
`buy_machine` and `buy_land`, re-files the plan with `amend: true`, and queries
the result.

**Verdict: READY-WITH-GAPS.** All four pivot tools are registered, routed and
state-mutating; livestock/apiary/bees/machinery domains are derived from the
state those purchases write; the tick-system set is catalog-fixed and asserted on
every tick; invariants run at the night close; and a second same-year plan with
`amend: true` supersedes the first as the queryable baseline. The gaps are
observability and discoverability: `land` has no domain/capability row, the
agent-facing capability map omits `farm`/`bees` rows, re-baseline refusal carries
no enabling hint, and there is no committed pivot-evidence artifact.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Domains, capabilities, systems and plan are all fields of the agent observation; the four pivot tools are exposed pre-pivot. |
| 2 | Plan baseline | [02-plan-baseline.md](02-plan-baseline.md) | `record_farm_plan` persists one queryable plan per year via `extendedSystems.farmPlan`. |
| 3 | Pivot via real tools | [03-pivot-via-real-tools.md](03-pivot-via-real-tools.md) | Four registered tools, each routed by `invokeToolCore`, each mutating state and posting a ledger entry. |
| 4 | Domain growth | [04-domain-growth.md](04-domain-growth.md) | Livestock, apiary/bees and machinery domains and capability rows grow from the written state; land does not. |
| 5 | System-set invariance | [05-system-set-invariance.md](05-system-set-invariance.md) | `assertSameSystemSet` runs every tick against a catalog-derived expected set; a pivot cannot change it. |
| 6 | State validity | [06-state-validity.md](06-state-validity.md) | Summary tier every tick, full invariant hub at night close; pivot state passes the capability gate. |
| 7 | Re-baselining | [07-re-baselining.md](07-re-baselining.md) | `amend: true` produces a revisioned plan that `latestFarmPlan` resolves as the baseline; without it the call is refused with an empty payload. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Static evidence supports all three properties; no committed `--seed 1` pivot artifact exists. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and
exact file/symbol fixes.

## Findings summary

- **High: 1** — opaque, non-automatic re-baseline refusal (F1).
- **Medium: 2** — no `land` domain (F2); agent capability map omits `farm`/`bees` (F3).
- **Low: 5** — non-dispatcher system-name divergence (F4), free-form acreage keys
  (F5), global plan cap with no pruning (F6), no committed pivot-evidence artifact
  (F7), dead `activeEnterpriseDomains` alias (F8).

## Evidence labels

- **source-verified** — read in this checkout; every finding cites a `file#symbol`
  pair together with its live-caller chain.
- **committed-artifact** — a committed doc or reference file.
- **runtime-probed: NONE** — per operator constraint, no tests, harnesses, CI
  checks, or fixed-seed dispatcher probe were executed. Runtime behavior was **not
  re-probed**; all conclusions rest on static file/symbol evidence.
- **historical** — the prior report in this folder (dated 2026-12-16) was treated
  only as a lead; see "Resolved since prior audit" in `findings-and-fixes.md`.

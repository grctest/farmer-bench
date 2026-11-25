# Manure and nutrient-plan farmer — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** The physical manure loop (priced registration, nightly fill/overflow, compost curing, nutrient-bearing application, haul) is live through current source. The defining compliance premise is not reachable: MMP applicability uses the greater of installed CFO design capacity and live animal units, but the opening capacity is 400 AU against a 500 AU threshold and no public tool writes a higher design-capacity seam. No runtime success is claimed; this is a source-only snapshot.

- **Technical support:** Partial. Storage/application/haul/compost tools have live handlers and Night callers, but the MMP threshold, cadence enforcement and deadline observability are incomplete.
- **Economic viability:** Not demonstrated. No MMP/manure band is published, the compliance fee path is unreachable, and the committed reference leaves seed 1 unprofitable.

## Scope

`prompts/52-manure-nutrient-plan-farmer.md` §3 stages 1–7: orientation, plan/fees, storage, application, haul/compost, deadlines, profit. Fixed seed (`--seed 1`), `standard` ruleset, opening facilities, 365-day horizon.

## Method and evidence labels

- Read the prompt in full, all non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`, then current `src/`. Prior `agent-readiness-v3/v4` folders were consulted only after current-source analysis and as leads.
- Evidence labels: **source-verified**, **committed-artifact**, **historical**. Nothing is labelled runtime-probed.
- No `bun test`, check chain, CLI command, script, runtime probe or live provider was run. No source, test, catalog, config or `lat.md/` file was modified.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 1 | 1 | 3 | 4 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Plan and fees | Not functional | [stage-2-plan-and-fees.md](stage-2-plan-and-fees.md) |
| 3 Storage | Partially functional | [stage-3-storage.md](stage-3-storage.md) |
| 4 Application | Partially functional | [stage-4-application.md](stage-4-application.md) |
| 5 Haul and compost | Partially functional | [stage-5-haul-and-compost.md](stage-5-haul-and-compost.md) |
| 6 Deadlines | Partially functional | [stage-6-deadlines.md](stage-6-deadlines.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. MF-01 — MMP 500 AU threshold unreachable from 400 AU opening capacity; no tool writes design capacity.
2. MF-02 — no manure/MMP profitability band; seed 1 unprofitable.
3. MF-03 — cadence enforcement reported `unconfigured`.
4. MF-04 — setbacks read static field state, not agent-controlled distances.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

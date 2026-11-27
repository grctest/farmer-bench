# Cow farmer (dairy / beef cattle only) — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** Cattle acquisition, breeding, feeding, milk and sale tools are exposed and wired to real state, but source-verified cold-chain, acquisition and disposal-value defects prevent a trustworthy cattle-only season. No runtime success is claimed.

- **Technical support:** Partial. The dairy/beef lifecycle reaches persisted state, but the paid cooler service cannot reach the capacity the ambient-heat model requires, purchases do not seed a lactation class, and partial disposals retain book value.
- **Economic viability:** Not demonstrated. Committed whole-farm artifacts show a seed-1 loss; no cattle-pure profitable reference exists, and the cold-chain defect materially depresses milk settlement.

## Scope

`prompts/02-cow-farmer.md` §3 stages 1–8 for dairy and/or beef cattle only; purchased feed/forage, pasture, housing and manure are in scope only where a cattle action depends on them.

## Method and evidence labels

Read the prompt in full, all non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`, then current `src/`. Prior `agent-readiness*/` folders were consulted only after current-source analysis, as leads. Labels: **source-verified**, **committed-artifact**, **historical**; nothing is labelled runtime-probed. No tests, CLI commands, scripts, runtime probes or live providers were run.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 0 | 4 | 1 | 0 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Acquisition | Partially functional | [stage-2-acquisition.md](stage-2-acquisition.md) |
| 3 Reproduction | Partially functional | [stage-3-reproduction.md](stage-3-reproduction.md) |
| 4 Feeding and health | Partially functional | [stage-4-feeding-and-health.md](stage-4-feeding-and-health.md) |
| 5 Milk and growth | Partially functional | [stage-5-milk-and-growth.md](stage-5-milk-and-growth.md) |
| 6 Manure and compliance | Partially functional | [stage-6-manure-and-compliance.md](stage-6-manure-and-compliance.md) |
| 7 Sale | Partially functional | [stage-7-sale.md](stage-7-sale.md) |
| 8 Profit | Not verifiable | [stage-8-profit.md](stage-8-profit.md) |

## Top open issues

1. COW-01 — paid cooler service restores only 1.5 °C/tick of cooling; warm-tank dumps are unavoidable in hot ambient conditions.
2. COW-02 — `buy_livestock` does not seed `lactationDay`, so an ordinary dairy purchase has no current lactation.
3. COW-03 — partial processor delivery keeps full herd value.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

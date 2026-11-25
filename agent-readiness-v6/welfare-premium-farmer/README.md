# Welfare-premium farmer — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** Welfare scoring, housing bands, gentle transport and premium settlement are live in current source and reach cash/NAV through the processing and sales paths. A free care-feed reserve credit mints NAV, however, and no welfare-premium profitability band is published. No runtime success is claimed; this is a source-only snapshot.

- **Technical support:** Partial. `husbandry_task`, `get_welfare_report`, housing/pasture tools and all sale outlets have live handlers and Night callers, but the daily-care feed task credits book value without a lot debit or cash cost.
- **Economic viability:** Not demonstrated. The committed reference leaves seed 1 unprofitable and no welfare-band counterfactual exists; the integrity defect makes any persona margin unreliable.

## Scope

`prompts/50-welfare-premium-farmer.md` §3 stages 1–7: orientation, care ledgers, housing/stocking, husbandry, transport, premium settlement, profit. Fixed seed (`--seed 1`), `standard` ruleset, opening herd/housing state, 365-day horizon.

## Method and evidence labels

- Read the prompt in full, all non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`, then current `src/`. Prior `agent-readiness-v3/v4` folders were consulted only after current-source analysis and as leads.
- Evidence labels: **source-verified**, **committed-artifact**, **historical**. Nothing is labelled runtime-probed.
- No `bun test`, check chain, CLI command, script, runtime probe or live provider was run. No source, test, catalog, config or `lat.md/` file was modified.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 1 | 1 | 0 | 3 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Care ledgers | Partially functional | [stage-2-care-ledgers.md](stage-2-care-ledgers.md) |
| 3 Housing and stocking | Partially functional | [stage-3-housing-and-stocking.md](stage-3-housing-and-stocking.md) |
| 4 Husbandry | Fully functional | [stage-4-husbandry.md](stage-4-husbandry.md) |
| 5 Transport | Fully functional | [stage-5-transport.md](stage-5-transport.md) |
| 6 Premium settlement | Partially functional | [stage-6-premium-settlement.md](stage-6-premium-settlement.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. WP-01 — `husbandry_task task=feed` credits NAV-counted feed reserve value at zero cash/lot cost.
2. WP-02 — committed seed 1 unprofitable and no welfare-premium band.
3. WP-03 — welfare floor constant duplicated locally instead of single-sourced.
4. WP-04 — processor pickup uses average health as a welfare proxy.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

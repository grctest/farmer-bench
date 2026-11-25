# Chicken farmer (layers / broilers) — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** The narrow layer/broiler seam is exposed, reachable and executed through current source, but source-verified money-mint and state-corruption defects break economic and safety integrity. No runtime success is claimed; this is a source-only snapshot.

- **Technical support:** Partial. The `manage_poultry` lifecycle, acquisition, care, health, production and sale tools have live handlers and Night/tick callers, but collection/ration paths can create value ex nihilo and partial disposals retain book value.
- **Economic viability:** Not demonstrated. Committed artifacts report a whole-farm seed-1 loss and no poultry-pure profitable reference exists; integrity defects make any persona margin unreliable.

## Scope

`prompts/01-chicken-farmer.md` §3 stages 1–8: orientation, acquisition, setup, daily care, health/breeding, production, harvest/sale, profit for layers/broilers only. Feed purchase, housing, predator control and sale outlets are in scope only where a poultry action depends on them.

## Method and evidence labels

- Read the prompt in full, all non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`, then current `src/`. Prior `agent-readiness*/` folders were consulted only after current-source analysis and only as leads.
- Evidence labels: **source-verified** (traced in current source), **committed-artifact** (existing repository artifact read, not recomputed), **historical** (prior audit only). Nothing is labelled runtime-probed.
- No `bun test`, check chain, CLI command, script, runtime probe or live provider was run. No source, test, catalog, config or `lat.md/` file was modified.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 2 | 4 | 2 | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Acquisition | Partially functional | [stage-2-acquisition.md](stage-2-acquisition.md) |
| 3 Setup | Partially functional | [stage-3-setup.md](stage-3-setup.md) |
| 4 Daily care | Partially functional | [stage-4-daily-care.md](stage-4-daily-care.md) |
| 5 Health and breeding | Partially functional | [stage-5-health-and-breeding.md](stage-5-health-and-breeding.md) |
| 6 Production | Partially functional | [stage-6-production.md](stage-6-production.md) |
| 7 Harvest and sale | Partially functional | [stage-7-harvest-and-sale.md](stage-7-harvest-and-sale.md) |
| 8 Profit | Not verifiable | [stage-8-profit.md](stage-8-profit.md) |

## Top open issues

1. CHK-01 — `collect_eggs` mints saleable egg units with no laying-state gate.
2. CHK-02 — generic `husbandry_task feed` creates feed reserve value without inventory or cash debit.
3. CHK-03 — partial processor delivery reduces head but retains full herd `valueCents`.
4. CHK-04 — scheduled product sale can remove live head a second time without a value write-down.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

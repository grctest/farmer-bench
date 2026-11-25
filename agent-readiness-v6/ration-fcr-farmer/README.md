# Ration / FCR farmer — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** The feed-efficiency seam is exposed, reachable and executed in current source: ration completeness, phase/bunk/heat/water discipline and feed hazards reach the nightly gain and health math. However a declarative-multi-component gap lets a caller score a full ration while debiting only one lot, and no feed-efficiency profitability band exists. No runtime success is claimed; this is a source-only snapshot.

- **Technical support:** Partial. `manage_livestock action=feed`, `mix_tmr`, `manage_water` and the Night herd tick have live handlers and callers, but multi-line rations are scored from declared component ids rather than physically consumed lots.
- **Economic viability:** Not demonstrated. The committed reference shows seed 1 unprofitable and no ration/FCR-specific counterfactual band exists; integrity gaps make persona margin unreliable.

## Scope

`prompts/49-ration-fcr-farmer.md` §3 stages 1–7: orientation, mix design, weather adjustment, delivery discipline, growth, hazards, profit. Housing, disease programmes, breeding and marketing are in scope only where a feed decision changes them. Fixed seed (`--seed 1`), `standard` ruleset, opening herd state, 365-day horizon (4 phases).

## Method and evidence labels

- Read the prompt in full, all non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`, then current `src/`. Prior `agent-readiness-v3/v4` folders were consulted only after current-source analysis and as leads.
- Evidence labels: **source-verified** (traced in current source), **committed-artifact** (existing repository artifact read, not recomputed), **historical** (prior audit only). Nothing is labelled runtime-probed.
- No `bun test`, check chain, CLI command, script, runtime probe or live provider was run. No source, test, catalog, config or `lat.md/` file was modified.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 0 | 2 | 1 | 4 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Mix design | Partially functional | [stage-2-mix-design.md](stage-2-mix-design.md) |
| 3 Weather adjustment | Partially functional | [stage-3-weather-adjustment.md](stage-3-weather-adjustment.md) |
| 4 Delivery discipline | Partially functional | [stage-4-delivery-discipline.md](stage-4-delivery-discipline.md) |
| 5 Growth | Partially functional | [stage-5-growth.md](stage-5-growth.md) |
| 6 Hazards | Partially functional | [stage-6-hazards.md](stage-6-hazards.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. RF-01 — `feedLivestock` scores declared `components` but debits only one inventory lot.
2. RF-02 — committed seed 1 is unprofitable and no FCR-specific profitability band exists.
3. RF-03 — `feedHazard` recognizes only four legacy ingredient strings; catalog feed SKUs are "Unknown ingredient".
4. RF-04 — no cumulative feed/gain (`gainPerKgFeed`) metric reaches observation or NAV.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

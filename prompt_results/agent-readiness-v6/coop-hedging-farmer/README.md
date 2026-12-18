# Co-op and price-hedging farmer - agent-readiness audit

Prompt: `prompts/scenario-prompts/21-coop-hedging-farmer.md`
Audited: FarmBench source tree at `/workspace/farmer-bench` (`realism_v1`, sole ruleset).
Mode: **source-only audit**. No tests, no full check chain, no live model provider and no dispatcher probe were run (operator constraint; probe not authorized). Therefore **no claim below is runtime-probed**.

**Overall verdict: Partially functional**

- **Technical support: Partially functional.** The marketing-institution surface is exposed, reachable and mostly executed: co-op membership, capital calls, patronage, forward/HTA/basis/min-price contracts, options, futures, negotiation and reputation all have one registry entry each and live engine handlers. But the forward-delivery settlement can persist a contract state that the invariant hub rejects (CH-01, Critical), `cancel_forward_contract` and `claim_force_majeure` write statuses the hub rejects (CH-02), the forward-cancel formula monetizes the forward premium (CH-03), a seller shortfall is attributed to the buyer and haircuts the farm's own receivable (CH-04), futures position ids can collide (CH-05), and open derivative value is absent from NAV (CH-06).
- **Economic result: Not established.** No 365-day persona run exists, and none could be executed in this audit. The only committed 365-day artifact is a generic standard scripted year, unprofitable on every published seed (`docs/reference/scripted-year-baseline.json`: profit -23,045,970 / -27,508,202 / -16,597,981 cents against a 35,110,638-cent opening NAV), and it records zero harvested crop lots, so it says nothing about a marketing-led co-op strategy. The committed counterfactual artifact's forward, negotiation and futures-margin lenses are byte-identical label-only variants and its patronage lens is a generic lot-value sale (CH-22), so they are not economic evidence either. No fixed-seed co-op/hedging margin is claimed.

## Persona record

| Item | Value |
|---|---|
| Seed | `1` (fixed for any hypothetical run; **no run executed**) |
| Ruleset | `realism_v1` (sole ruleset; `src/farmbench/engine/run-config.ts`) |
| Opening scenario | `standard` (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) from `src/farmbench/engine/scenario.ts#buildStartingState`: 40-acre field, 10,000,000c cash (`STARTING_CASH_CENTS`), opening fleet and inventory |
| Horizon | 365 days / 1,460 ticks (4 phases/day), one crop year |
| Persona | An AI marketing agent: joins the co-op, tracks equity and capital calls, signs forward/HTA/basis/min-price contracts, opens and settles options and futures, negotiates, keeps buyer reputation, and reads report-day timing. It does not build new enterprises or deep machinery/labour hierarchies. |

## Stages

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 | Co-op | [stage-2-coop.md](stage-2-coop.md) | Partially functional |
| 3 | Forward contracts | [stage-3-forward-contracts.md](stage-3-forward-contracts.md) | Partially functional |
| 4 | Options and futures | [stage-4-options-and-futures.md](stage-4-options-and-futures.md) | Partially functional |
| 5 | Negotiation and sale | [stage-5-negotiation-and-sale.md](stage-5-negotiation-and-sale.md) | Partially functional |
| 6 | Reputation and collections | [stage-6-reputation-and-collections.md](stage-6-reputation-and-collections.md) | Partially functional |
| 7 | Profit and repeatability | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Not verifiable |

Supporting documents:

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings, exact fixes, positive/negative regression scenarios.
- [verification.md](verification.md) - method, symbol verification table, evidence inventory, coverage gaps.

## Evidence labels

- **source-verified** - read directly in current `src/farmbench` source during this session.
- **committed-artifact** - a checked-in JSON/Markdown or catalog statement: dated evidence, not proof that today's source behaves identically.
- **runtime-probed** - **none** in this audit.
- **historical** - prior audit notes, used only as leads after current-source analysis (`prompt_results/agent-sales-readiness-v2/37-coop-patronage-farmer`, `prompt_results/entity-readiness/finance/coop-capital-call`).

## Scope guardrails applied

Household and post-death succession planning were not audited. Production agronomy was read only where it produces a sellable lot. `plans/` and `deferred/` were not read, and no source, test, catalog, configuration or `lat.md` file was modified.

# Honey farmer (apiary only) - agent-readiness audit

Prompt: `prompts/scenario-prompts/06-honey-farmer.md`
Audited: FarmBench source tree at `/workspace/farmer-bench` (`realism_v1`, sole ruleset).
Mode: **source-only audit**. No tests, no full check chain, no live model provider and no dispatcher probe were run (operator constraint; probe not authorized). Therefore **no claim below is runtime-probed**.

**Overall verdict: Not functional**

- **Technical support: Not functional end-to-end.** Orientation, establishment, colony management, pollination and Evening harvest are exposed, reachable and executed through the public surface: `get_apiary_quality` (`src/farmbench/tools/registry/foundation.ts:189`), `get_bee_treatment_guard` (`src/farmbench/tools/livestock/bees.ts:23`), exactly one `manage_bees` registration (`src/farmbench/tools/livestock/apiary.ts:46`), the apiary system in the canonical tick (`src/farmbench/engine/tick.ts:33`), the split gate shared by observation and handler (`src/farmbench/engine/apiary-gates.ts#splitGate`), and Evening-gated harvest (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:68`). But the terminal economic loop cannot complete: on an apiary-only farm `sell_product` - the canonical honey outlet, and the handler every direct channel reuses - is hidden by the livestock-domain gate (`src/farmbench/tools/registry.ts:1041-1077`), and a freshly harvested honey lot carries no origin, so `sellLivestockProduct` refuses it as `TRACEABILITY_INCOMPLETE` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:759-771`, `src/farmbench/engine/food-safety.ts:28,432-455`). Both are Critical core-loop blockers.
- **Economic result: Not established.** There is no fixed-seed apiary-only margin (HNY-01 still open). The only committed apiary evidence is two seed-3 lens counterfactuals in `docs/reference/scripted-year-baseline.json` (`honey-humidity-storage-farmer` +65,000c NAV; `20-honey-grade-buyer-bands-farmer` +55,910c cash), which price single seams, not a season. Source-derived arithmetic (see `06-sale-and-profit.md`) puts one hive-year at roughly +13,000c net *if* honey can be sold, and at roughly -5,000c plus hive capital when only pollination can settle - and honey cannot currently be sold at all.

## Persona record

| Item | Value |
|---|---|
| Seed | `honey-farmer-audit-2026` (fixed for any hypothetical run; **no run executed**) |
| Ruleset | `realism_v1` (sole ruleset; `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `standard` opening from `src/farmbench/engine/scenario.ts#buildStartingState`: apiary empty (`apiary: []`, scenario.ts:790), 10,000,000c cash, no herds |
| Horizon | 365 days / 1,460 ticks (4 phases/day), one crop year |
| Persona | Apiary enterprise only: establish, place/split, feed/water/treat/requeen, accept pollination contracts, harvest and sell honey. No crop sales, cattle, poultry or greenhouses. |
| Probe | Not authorized: runtime behavior marked **not re-probed**. |

## Stages

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Fully functional |
| 2 | Establishment | [02-establishment.md](02-establishment.md) | Partially functional |
| 3 | Colony management | [03-colony-management.md](03-colony-management.md) | Partially functional |
| 4 | Pollination | [04-pollination.md](04-pollination.md) | Partially functional |
| 5 | Harvest | [05-harvest.md](05-harvest.md) | Partially functional |
| 6 | Sale and profit | [06-sale-and-profit.md](06-sale-and-profit.md) | Not functional |

Supporting documents:

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings, exact fixes, positive/negative regression scenarios.
- [verification.md](verification.md) - method, symbol verification table, evidence inventory, coverage gaps.

## Evidence labels

- **source-verified** - read directly from current source in this audit.
- **committed-artifact** - read from a committed artifact (reference baseline, tests, docs).
- **runtime-probed** - none: no probe was authorized or run.
- **historical** - earlier audit or changelog statement, used only as a lead.

## Verdict rule

A stage is fully functional only when it is exposed, reachable, executed, effective, observable/recoverable, settled/durable and repeatable/economical. Technical support and economic viability are reported separately; neither generic reference profitability nor one seed establishes persona profitability.

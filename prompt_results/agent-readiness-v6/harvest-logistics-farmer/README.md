# Harvest-logistics farmer — agent readiness v6 (source-only)

Source-only audit of the harvest-coordination tech tree through the public tool surface; no runtime success or persona profitability is claimed.

**Overall verdict: Partially functional**

- **Technical support:** Partially functional — contractor market booking and Night settlement are live, but the `manage_harvest` cart/crew/straw records are advisory: cart capacity is caller-authored, starvation only raises alerts, crew booking posts a fixed cost with no executable work, and straw fate has no residue/nutrient consumer.
- **Economic viability:** Not verifiable — no fixed-seed 365-day coordination-season probe was run.

## Scope

Seven stages of prompt 33 §3; coordination only, not combine tuning, drying, marketing or selling custom work.

## Method and evidence

- Assigned prompt read in full; non-test `lat.md/` implementation map plus root `README.md`/`CHANGELOG.md` read first; current `src/` re-derived afterwards. Prior audit material was treated as historical leads only.

- No `bun test`, full check chain, CLI invocation, fixed-seed probe, or live model provider was run. Dispatcher/schema runtime success is **not** claimed.

- Audit frame recorded in every artifact: seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 2 |
| Low | 0 |

## Stage documents
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Grain carts | Partially functional | [stage-2-grain-carts.md](stage-2-grain-carts.md) |
| 3 | Custom crews | Partially functional | [stage-3-custom-crews.md](stage-3-custom-crews.md) |
| 4 | Standing effects | Partially functional | [stage-4-standing-effects.md](stage-4-standing-effects.md) |
| 5 | Straw fate | Partially functional | [stage-5-straw-fate.md](stage-5-straw-fate.md) |
| 6 | Cost settlement | Fully functional | [stage-6-cost-settlement.md](stage-6-cost-settlement.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **V33-01 (High)** — Grain-cart assignment is caller-authored and starvation changes only an alert (engine/harvest-logistics.ts#assignGrainCart:80-114; #harvestLogisticsAlerts:227-236; tools/registry/harvest-logistics.ts:38-43; engine/observe-views.ts:2898)
- **V33-02 (Medium)** — manage_harvest crew booking posts cost but creates no executable field work (engine/harvest-logistics.ts#bookCustomCrew:117-204 (ledger :161-173); tools/registry-work-order-harvest.ts:54)
- **V33-03 (Medium)** — Straw fate has no residue or nutrient consumer (engine/harvest-logistics.ts#setStrawFate:207-224; engine/state/field-state.ts#FieldState:55; engine/observe-views.ts:1665; engine/crop-completion.ts#residueKgHaForHarvest:487)

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — documents, symbols, evidence classes, limits and unresolved checks.

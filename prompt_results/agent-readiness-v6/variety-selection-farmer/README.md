# Variety-selection farmer — audit index (56)

**Verdict: Partially functional.** Technical support: **Partially supported (source-verified)** — planting a named variety changes yield/GDD/stress settlement, but the ranking tool cannot rank for a field or destination and no ranking decision is persisted (VS-01). Economic viability: **Not established** — no persona probe run; committed reference is a different driver and unprofitable on seeds 1–3 (`README.md:3`, committed-artifact).

Frame: `--seed 1` notional, single ruleset, 365-day horizon, runtime **not re-probed**. Claims source-verified unless labelled historical/committed-artifact. Common plumbing: `TOOL_REGISTRY` (`registry.ts:584`, duplicates throw `:644`), `providerVisibleTools:771`, `exportToolSchemas:837`, `availableToolsForState:745`, Night mutation block (`dispatcher.ts:1208-1227`).

| # | Stage | Verdict |
|---|---|---|
| 1 | [01-orientation.md](01-orientation.md) | Partial — field/market reads live, ranking input is caller numbers |
| 2 | [02-ranking.md](02-ranking.md) | Partial/High defect — VS-01 still open, engine-only ranking |
| 3 | [03-ordering.md](03-ordering.md) | Partial — delivery/deposit/stock live; refuge-programme deadlock |
| 4 | [04-planting.md](04-planting.md) | Partial — variety effect live; VS-02 auto-bind exists but tool description stale, partial-arg substitution |
| 5 | [05-stewardship.md](05-stewardship.md) | Partial — SKU/lot gates live at planting; refuge attestation caller-trusted in default path |
| 6 | [06-soil-interaction.md](06-soil-interaction.md) | Partial — soil-class ceiling live at planting; compaction/stone live at harvest grading; lime-stale bounded |
| 7 | [07-profit.md](07-profit.md) | Not established economically |

Top findings: VS-01 (High, ranking has no field/destination/catalog-union surface), VS-02 description/partial-bind (Medium), refuge-order deadlock for signed refuge programmes (High, stage 3/5), default-path refuge is attestation-only (Medium).

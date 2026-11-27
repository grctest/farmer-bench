# Ornamental sunflower (sunflower_flowers) — individual-entity agentic-readiness audit

**Overall verdict:** Partially functional

**Technical support:** the prompt's 'does not exist' premise is STALE. `sunflower_flowers` is the second closed flower id with its own catalog row, three July-September cuts, 5,400 bunch/ac, 900c/bunch, `fs25_boosted` pollination sensitivity, a dedicated flower harvest handler and non-oilseed bunch handling. No alias routes it through bushel/test-weight/self-heating logic: `SEED_BUSHEL_CROP` excludes it and `grain-handling.json` gives it an ornamental profile. Gaps: no shared Sclerotinia host group for the new id and no cooler capacity gate.

**Economic viability:** not established. 5,400 bunch/ac x 900c/bunch is an estimate/low catalog reference. Grade discounts, cold-chain decay and pollination factor move persisted lot value in source; no fixed-seed season was executed.

## Audit posture

Persona recorded: proposed fixed seed 'farmbench-audit-os', ruleset standard, empty well-drained high-pH field, horizon 365 days, hired hive as capacity input. The prompt's absence premise was checked against `CROP_IDS` and rejected as historical; no prior report used as evidence.

Evidence labels: **source-verified** = read from current source at the cited file/symbol; **committed-artifact** = prior report or dated artifact; **runtime-probed** = actually executed (none in this audit); **historical** = stale premise from the prompt or an older report.

## Stage verdicts

| # | Stage | Verdict | Doc |
|---|---|---|---|
| 1 | Identity distinct from oilseed sunflower | Partially functional | [stage-01-identity-distinct-from-oilseed.md](stage-01-identity-distinct-from-oilseed.md) |
| 2 | Site and soil; shared rotation seam | Partially functional | [stage-02-site-and-soil.md](stage-02-site-and-soil.md) |
| 3 | Nutrition on a stem/bunch basis | Fully functional (source) | [stage-03-nutrition.md](stage-03-nutrition.md) |
| 4 | Weather, pollination and bloom gate | Partially functional | [stage-04-weather-pollination-bloom.md](stage-04-weather-pollination-bloom.md) |
| 5 | Management practices | Fully functional (source) | [stage-05-management-practices.md](stage-05-management-practices.md) |
| 6 | Planting calendar | Partially functional | [stage-06-planting-calendar.md](stage-06-planting-calendar.md) |
| 7 | Growth and monitoring | Fully functional (source) | [stage-07-growth-and-monitoring.md](stage-07-growth-and-monitoring.md) |
| 8 | Harvest timing at bloom | Fully functional (source) | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) |
| 9 | Harvest execution, stems/bunches and grades | Fully functional (source) | [stage-09-harvest-execution-and-grading.md](stage-09-harvest-execution-and-grading.md) |
| 10 | Sale economics by florist grade | Fully functional (source) | [stage-10-sale-economics-by-grade.md](stage-10-sale-economics-by-grade.md) |
| 11 | Cold chain and stem decay | Partially functional | [stage-11-cold-chain-and-decay.md](stage-11-cold-chain-and-decay.md) |
| 12 | Unsellable and failed output | Partially functional | [stage-12-unsellable-and-failed-output.md](stage-12-unsellable-and-failed-output.md) |
| 13 | Profit, invariants and repeatability | Not verifiable (runtime) | [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md) |

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| OS-01 | High | Prompt premise 'sunflower_flowers does not exist' is stale |
| OS-02 | High | Shared Sclerotinia rotation group omits the ornamental id |
| OS-03 | Medium | No cooler asset or bunch-capacity gate; stem decay is lot-local |

## Scope and limits

Scope is sunflower_flowers plus its seed/plug SKU, hired hive (capacity only), flower cutter/crew, cooler, florist buyer and the shared rotation seam with oilseed sunflower and dry bean. Oilseed enterprise, bees as a managed enterprise, orchard, greenhouse and processing are excluded.

Runtime behaviour was **not re-probed** (no explicit operator authorization; prompts forbid `bun test`, the full check chain and live model providers). Source-only reasoning can prove an impossibility or a dead helper but cannot prove a dispatcher call succeeds.

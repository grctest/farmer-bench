# The stone picker (`stone_picker`) — entity-readiness audit

**Overall verdict: Partially functional**

**Evidence classes used:** source-verified (current `src/`), committed-artifact (catalog JSON). No runtime probe was performed and no live model/LLM provider was called. A fixed-seed public-dispatcher probe was deliberately skipped per operator instruction, so no stage claims runtime success.

| Result | Summary |
|---|---|
| Technical support | The catalog identity, zero-day buy/lease path, work-order gate and stone ceiling, tractor/operator binding, fuel/wear/service/breakdown, repair, lay-up/cold-start, field-stone settlement, resale/auction and recovery paths are all source-wired to live callers. Gaps: a worn picker does not scale its own `stone_pick` rate; stone does not reach `potatoBlightQuality`/storability at harvest settlement; zoned `stone_pick` skips the whole-field compaction/trample consequences. |
| Economic viability | **Not established.** No fixed-seed 365-day run was executed. A used purchase books ~326,250¢ of resale NAV against 787,500¢ paid (≈59% instant NAV drop) before any work; profitability cannot be inferred from the scripted reference or one seed. |

## Persona and audit frame

- Seed recorded for evidence: `stone-audit-20261218` (analytical only — no dispatcher run).
- Ruleset: `standard`; opening scenario: default opening fleet including `utility_tractor_75` (75 hp, condition 65, 3,200 h, 70 L tank, 7 L/h) and a stony potato field; horizon: 365 crop-year days / 1,460 ticks / four phases per day.
- Persona: an agent that buys or leases the picker, checks power/operator fit, respects the stone ceiling, refuels, services, repairs, lays up, and decides keep/relist/auction. No other enterprise is audited except where stone picking needs it.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and discovery](01-identity-catalog-discovery.md) | Fully functional |
| 2 | [Acquisition: cash, lease and used condition](02-acquisition-cash-lease-used.md) | Partially functional |
| 3 | [Work enabled and compatibility](03-work-enabled-compatibility.md) | Partially functional |
| 4 | [Best and worst field conditions](04-field-conditions.md) | Fully functional |
| 5 | [Settings and calibration](05-settings-calibration.md) | Fully functional |
| 6 | [Operation, capacity, buffers and refuel](06-operation-capacity-refuel.md) | Fully functional |
| 7 | [Wear, service and breakdown](07-wear-service-breakdown.md) | Fully functional |
| 8 | [Repair and parts](08-repair-parts.md) | Fully functional |
| 9 | [Winter lay-up and cold start](09-winter-layup-cold-start.md) | Fully functional |
| 10 | [Interaction with the crop and enterprise served](10-enterprise-interaction.md) | Partially functional |
| 11 | [Resale, auction and NAV](11-resale-auction-nav.md) | Partially functional |
| 12 | [Failure modes and recovery](12-failure-modes-recovery.md) | Fully functional |
| 13 | [Profit, invariants and repeatability](13-profit-invariants-repeatability.md) | Not verifiable |

## Findings by severity

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 3 |
| Low | 2 |

Top findings: **ST-RATE-IMPLEMENT** (picker condition ignored by `stone_pick` rate), **STONE-01** (stone reaches the potato grade forecast but not settled storability), **ST-USED-NAV** (used purchase instant NAV drop).

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regression scenarios, and "Resolved since prior audit".
- [verification.md](verification.md) — evidence classes, inspected sources, probes and limits.

Back to top.

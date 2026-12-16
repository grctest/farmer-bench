# Processing-and-auction market farmer — agent readiness audit (v6)

**Persona:** cull-and-meat seller. Edge is outlet routing between processor slots and auctions net of fees.
**Assigned prompt:** `prompts/scenario-prompts/73-processing-auction-market-farmer.md`

**Verdict: Partially functional.**
- Technical support: processor and auction paths are registered, capacity-ledgered, gated by one sale gate and settled through receivables/cash. Pickup-day capacity is checked against today's usage and never reserved, so future pickup days can be overbooked.
- Economic result: **not established** (source-only).

## Audit basis
- Seed / ruleset / opening / horizon: documented `--seed 1`, `realism_v1`, default opening, 365 days; detail `individual` by default. No runtime probe.
- Docs: all non-test `lat.md` files (frontend out of scope), `README.md`, `CHANGELOG.md`.
- Source: `marketsToolEntries`, `manageLivestockDepth`, `sellLivestockProduct`, `animalCareToolEntries` → `livestock-processing.ts` → Night `settleDueProcessing` (`market-system.ts:550`) → sale gate → ledger/NAV → invariants.

## Stages
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Processor path | partially functional | [stage-2-processor-path.md](stage-2-processor-path.md) |
| 3 | Auction path | fully functional | [stage-3-auction-path.md](stage-3-auction-path.md) |
| 4 | Sale gates | fully functional | [stage-4-sale-gates.md](stage-4-sale-gates.md) |
| 5 | Weight advice | fully functional | [stage-5-weight-advice.md](stage-5-weight-advice.md) |
| 6 | Settlement | fully functional | [stage-6-settlement.md](stage-6-settlement.md) |
| 7 | Profit and repeatability | not verifiable (economic) | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Findings (ranked; detail in [findings-and-fixes.md](findings-and-fixes.md))
| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| PA-2 | Medium | Pickup-day capacity is checked against today's usage and never reserved, so future pickup days can be overbooked and the two processor handlers do not share future-day capacity | `src/farmbench/tools/registry/markets.ts` (`send_to_processing`), `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots` |
| PA-3 | Medium | `pickupDay` is validated only as a safe integer ≥ today, not against an upper bound; the dated claim that an out-of-range day persists a scheduled item the Night invariant rejects was not re-derived | `src/farmbench/tools/registry/markets.ts` (pickupDay validation), `#processorPickupFromSale` |
| PA-4 | Low | The deadstock rejection names `manage_livestock action:depopulate` instead of the disposal task | `src/farmbench/engine/livestock-sale-gate.ts` (line 134) |

Resolved / not reproduced: the two prior suspicions were refuted - both processor handlers call `processorCapacityForState`/`processorDeliverySlots`, and `settleDueProcessing` is called at `market-system.ts:550`. PA-01 is not reproducible (`markets.ts` reads `herdId` with `UNKNOWN_HERD`, species-mismatch and head checks). See [verification.md](verification.md).

# Findings and fixes

Severity-ranked findings with exact fixes and regression scenarios.

Frame: seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

| ID | Severity | Title | Primary evidence |
|---|---|---|---|
| V30-01 | Medium | Reputation-priced elevator settlement ticket helper is dead | engine/elevator.ts#elevatorSettlementWithReputation:1198; #applyReputationTermsToSettlement:1184 |
| V30-02 | Low | No public rank_haul_destinations tool (naming-drift guard) | tools/registry.ts#TOOL_REGISTRY; engine/elevator.ts#elevatorBuyerAlternatives:585 |

## V30-01 — Reputation-priced elevator settlement ticket helper is dead (Medium)

**Evidence class:** source-verified

Both helpers apply `reputationTermsMultiplier` to a settlement ticket, but a whole-tree caller search finds no production invocation. Live reputation reaches price through `buyer-standing.ts` priceMultiplier/termsMultiplier and `deliveryMissPenaltyCents`, consumed by `settledLotPriceCents` in logistics.ts:1627 and other outlets, so missed windows do change cash in the live path. The dedicated advertised ticket path is unreachable (source-verified).

**Fix:** Route `settle_elevator` and `sell_spot` ticket builders through `elevatorSettlementWithReputation` with the buyer standing score, or delete the dead helpers and cite buyer-standing.ts as the sole reputation authority.

**Positive regression:** A low-standing buyer receives a lower posted `netCents` through the settlement ticket path.

**Negative regression:** Removing buyer-standing.ts priceMultiplier must break a settlement price assertion; removing the dead helper alone must not change cash.

## V30-02 — No public rank_haul_destinations tool (naming-drift guard) (Low)

**Evidence class:** source-verified

The prompt warns against inventing a public `rank_haul_destinations` tool. The registry has no such entry; ranking is correctly exposed through `get_elevator_matrix` (source-verified). Recorded as a verified absence rather than a defect.

**Fix:** Keep the doc warning; if a future tool is added, require a single registry entry and engine-marked basis only.

**Positive regression:** `get_elevator_matrix` returns ranked alternatives with engine basis/premium.

**Negative regression:** A caller passing `basisCentsPerBu` to `settle_elevator` sees it in `ignoredArgs` and receives the engine-marked price.

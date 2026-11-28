# Findings and fixes — elevator-matrix farmer

Severity-ranked findings re-derived from current source at commit `b22a8a34`. Each fix names the owning symbol and carries a positive and negative regression.

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). All evidence below is **source-verified**; no runtime probe was run.

| ID | Severity | Status | Title | Primary evidence |
|---|---|---|---|---|
| V30-01 | Medium → resolved | FIXED | Reputation terms now reach posted settlement price through a live caller | `logistics.ts:1662-1665` (`applyReputationTermsToSettlement`); `elevator.ts#applyReputationTermsToSettlement:1184` / `#elevatorSettlementWithReputation:1198` (wrapper unused) |
| V30-02 | Low | STILL OPEN (verified absence) | No public `rank_haul_destinations` tool | `tools/registry.ts#TOOL_REGISTRY`; `logistics.ts#rankHaulDestinations:435` (internal) / `get_elevator_matrix:757` |

## V30-01 — Reputation-priced settlement ticket helper (FIXED)

**Evidence class:** source-verified.

The prior audit found `elevatorSettlementWithReputation`/`applyReputationTermsToSettlement` had no production caller. Current source calls `applyReputationTermsToSettlement` directly in the live settlement path at `logistics.ts:1662-1665`, multiplying the engine-floored price by buyer standing terms before cracked/mixing dockage and cash posting. Buyer standing also reaches price through `settledLotPriceCents` (`market-sale-paths.ts:205`) and `deliveryMissPenaltyCents` (`market-system.ts:729`). The material claim — "reputation changes settlement cash" — is now wired. The wrapper helper alone remains unused; that is naming drift, not a dead capability.

**Fix (residual):** Route ticket builders through the wrapper, or delete `elevatorSettlementWithReputation` and cite `applyReputationTermsToSettlement` + `buyer-standing.ts` as the sole reputation authorities.

**Positive regression:** A low-standing buyer receives a lower posted `netCents` through the settlement path (now true).

**Negative regression:** Removing the `applyReputationTermsToSettlement` call must break a settlement-price assertion; removing the wrapper alone must not change cash (confirming the finding is resolved).

## V30-02 — No public `rank_haul_destinations` tool (Low, verified absence, STILL OPEN)

**Evidence class:** source-verified.

The prompt warns against inventing a public `rank_haul_destinations` tool. The registry has no such entry (`registry.ts#TOOL_REGISTRY`); ranking is correctly exposed through `get_elevator_matrix` (`logistics.ts:757`) with engine basis/premium. `rankHaulDestinations` (`logistics.ts:435`) is an internal helper with live callers at `:798,950,1444` and in `markets-tool-sell-spot.ts:247`/`storage.ts:1213`. Recorded as a verified absence rather than a defect.

**Fix:** Keep the doc warning; if a future public tool is added, require a single registry entry and engine-marked basis only.

**Positive regression:** `get_elevator_matrix` returns ranked alternatives with engine basis/premium.

**Negative regression:** A caller passing `basisCentsPerBu` to `settle_elevator` sees it in `ignoredArgs` and receives the engine-marked price.

# Findings and fixes — elevator-matrix farmer

Severity-ranked findings re-derived from current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e`. Each fix names the owning symbol and carries a proposed positive and negative regression.

**Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days (1460 ticks). All evidence **source-verified**; no runtime probe.

| ID | Severity | Status | Title | Primary evidence |
|---|---|---|---|---|
| V30-01 | Medium → resolved | FIXED | Reputation terms reach posted settlement price via live caller | `logistics.ts:1662`; `elevator.ts#applyReputationTermsToSettlement:1184` / wrapper `:1198` |
| V30-02 | Low | STILL OPEN (verified absence) | No public `rank_haul_destinations` tool | `registry.ts#TOOL_REGISTRY`; `logistics.ts#rankHaulDestinations:435` (internal) |

## V30-01 — Reputation-priced settlement is live (FIXED)

**Evidence class:** source-verified.

Current source calls `applyReputationTermsToSettlement(flooredPriceCentsPerUnit, buyerScore, ...)` in the live settlement path at `tools/registry/logistics.ts:1662`, multiplying engine-floored price by buyer standing terms before cracked/mixing dockage and cash posting. Standing also reaches price through `market-sale-paths.ts#settledLotPriceCents` and `market-system.ts#deliveryMissPenaltyCents`. The wrapper `elevatorSettlementWithReputation` (`elevator.ts:1198`) is unused, but the material claim — reputation changes settlement cash — is wired.

**Fix (residual, optional):** Route ticket builders through the wrapper, or delete the wrapper and cite `applyReputationTermsToSettlement` as the sole reputation authority.

**Positive regression:** A low-standing buyer receives a lower posted `netCents` through the settlement path.

**Negative regression:** Removing the `applyReputationTermsToSettlement` call breaks a settlement-price assertion; removing the wrapper alone does not change cash.

## V30-02 — No public ranking tool (Low, verified absence, STILL OPEN)

**Evidence class:** source-verified.

The prompt forbids inventing `rank_haul_destinations`; the registry has no such entry. Ranking is exposed through `get_elevator_matrix` (`logistics.ts:757`) with engine basis/premium; `rankHaulDestinations` (`:435`) is internal with live callers at `:798,:950,:1444`, `storage.ts:1225`, `markets-tool-sell-spot.ts:247`. Recorded as a verified absence, not a defect.

**Fix:** Keep the documentation warning; if a public tool is added, require a single registry entry and engine-marked basis only.

**Positive regression:** `get_elevator_matrix` returns ranked alternatives with engine basis/premium.

**Negative regression:** A caller passing `basisCentsPerBu` to `settle_elevator` sees it in `ignoredArgs` and receives the engine-marked price (`basisCentsPerBu` is absent from the schema vocabulary, so the dispatcher also rejects it).

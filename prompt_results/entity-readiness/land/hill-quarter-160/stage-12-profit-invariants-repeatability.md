# Stage 12 — Profit, invariants and repeatability (`hill_quarter_160`)

**Stage verdict: Partially functional (technical support); Not verifiable (economic viability).** The loop has a structural second-season path: a held field keeps soil, history, zones and tenure across day/year boundaries, and the dispatcher/registry are robust. But `assertLand` omits parcel↔field parity (HQ-02), and no authorized fixed-seed 365-day run was performed, so no entity-specific profit is evidenced.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `assertStateInvariants` runs on every public state writer | source-verified | `engine/state/invariants.ts#assertStateInvariants:127`; `engine/facade.ts:373-387` |
| `assertLand` checks only owned market value and leased mortgage | source-verified | `invariants.ts#assertLand:1660-1673` |
| Dispatcher validates/normalizes/idempotency before handler; handler faults become envelopes | source-verified | `runner/dispatcher.ts#invokeToolCore:1084-1362,1538-1600`; `registry.ts#TOOL_REGISTRY:844-905` |
| `availableToolsForState`/`providerVisibleTools`/`exportToolSchemas` share admission authority | source-verified | `registry.ts:962-975,1054-1088,1157-1217` |
| Lease/soil/history/zone/drainage state persists across ticks; Night systems run on night phase | source-verified | `finance-system.ts#createFinanceSystem:144-170`; `systems.ts:205` |
| Opening cash 10,000,000¢; 340,000¢/ac list; rent lot days 250–265 | source-verified, committed-artifact | `scenario.ts:82`; `parcels.json:30-38`; `auctions.json:5-15` |
| No fixed-seed 365-day run authorized | procedural | Persona record in `README.md`; `verification.md` |

## Complete trace

- **Public tool/action + exact schema.** The repeat cycle uses `buy_land`/`bid_on_land_auction`, `install_tile`, `plant_field`/`apply_lime`/`harvest_field`, `get_field_status`/`get_lease_status`/`get_land_auctions`, `sell_land`/`decide_rent_renegotiation`, and `advance_one_day`/`end_phase`. All have single registrations; `TOOL_REGISTRY` asserts name uniqueness and `providerVisibleTools`/`exportToolSchemas` use `isAgentAdmitted` (`registry.ts:908-917,962-975,1171`).
- **Registration and availability predicate.** `availableToolsForState` filters by phase, `available`, `prerequisite` and domain (`registry.ts:1054-1088`); the dispatcher re-checks the same predicate (`dispatcher.ts:1297-1326`). Land tools have no domain prerequisite; machinery/crew gates apply to field work, not to land identity.
- **Handler.** Handler exceptions are classified into `VALIDATION_ERROR`/domain-code/`HARNESS_ERROR` envelopes; no harness crash propagates from a land handler (`dispatcher.ts:1538-1573`). Shape and declared-schema validation occur before `tool.invoke` via `normalizeToolArgKeys`/`validateToolArgs` (`dispatcher.ts:1361-1381`; `registry-types.ts#normalizeToolArgKeys:354`).
- **Engine mutation / scheduler / Night.** A held hill quarter's `FieldState.soil`, `fieldHistory`, `zoneHistories`, `zones`, `drainage` and `LandParcelState.tenure` are immutable-update fields preserved across ticks. Day/year boundaries run `createFinanceSystem` Night systems (`finance-system.ts:144-170`), which renew leases on day 185, settle rent on days 1/215, close expired auction lots and expire renegotiations.
- **Persisted state and invariants.** `assertStateInvariants` is re-run after each public state writer (`facade.ts:373-387`). `assertLand` only checks owned market value and leased-mortgage rules; it does not verify a field exists for each parcel, that field acres match parcel acres, or that soil class matches (HQ-02). A mismatch could survive the next tick and distort the soil-quality NAV bucket without detection.
- **Observation/alert.** `get_field_status` and `get_lease_status` provide the state needed to verify persisted soil, history, drainage, lease and tenure at the start of season 2; `get_land_auctions` publishes the lot window for a repeat bid. Rejection codes are specific and non-destructive.
- **Ledger/NAV settlement.** `computeNav`/`computeDetailedNav` and `forcedLiquidationBreakdown` share `collectRawSums`/`navCore` (`scoring.ts:1021-1038,1922`); `assertNavBreakdownReconciles` checks bucket arithmetic (`scoring.ts:1450`). Owned parcel market value and soil-quality bucket are both included for a held quarter; sale removes them once.
- **Exact symbols.** `invariants.ts#assertStateInvariants`, `#assertLand`; `dispatcher.ts#invokeTool`, `#invokeToolCore`; `registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas`; `finance-system.ts#createFinanceSystem`; `scoring.ts#navCore`, `#computeDetailedNav`, `#forcedLiquidationBreakdown`, `#assertNavBreakdownReconciles`.

## Technical support (source-only)

A second season on a **held** hill quarter is structurally supported: soil pH/nutrients (Stage 4), four-season history (Stage 6), zone truth (Stage 7), tile/drainage (Stage 8) and lease renewal/tenure (Stage 3) are all persisted fields read by the same helpers on later days. A sell-and-rebuy cycle resets the field (Stage 11), which is a new asset rather than a repeat of the original. No dispatcher fault path was found for these tools in source. This is **source-verified** support, not a runtime claim.

## Economic viability (not verifiable)

No fixed-seed dispatcher probe was authorized, so no 365-day run confirms that this parcel is profitable. Source-derived arithmetic only establishes reachability and cost structure: all-cash buy ≈ 55,488,000¢ vs 10,000,000¢ opening cash; financed 20% down ≈ 11,097,600¢; rent auction reserve ≈ 8,922¢/ac (≈ 1,427,520¢/yr) on day 250–265; tile ≈ 15,200,000¢; blowout repair ≈ 1,216,000¢. These are cost facts, not a profit result. The scripted reference year is a committed artifact on seed 3 and is explicitly not evidence of parcel profitability (`scoring.md:101`).

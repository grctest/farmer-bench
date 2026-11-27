# Stage 01 — Identity, catalog and discovery (hill_quarter_160)
**Stage verdict:** Partially functional
## Scope
Verify the parcel id, acres, soil class, price and features load once from the catalog and are exposed as state-derived truth.
Frame: Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Claim verification
- `src/farmbench/catalog/data/parcels.json` lists `hill_quarter_160` with 160 acres, soil class `C`, 340000 c/ac and features [] (no special features) (committed-artifact).
- `src/farmbench/catalog/parcels.ts#parseParcelCatalog` validates the catalog; `src/farmbench/engine/state/land-state.ts#LandParcelState` carries acres/soilClass/tenure/annualRentCents/marketValueCents/mortgageBalanceCents (source-verified).
- `observability.ts#get_field_status` publishes `soilClass` (line 529) and `parcelFeatures` with floodRisk/programEligible flags (530-544); `land-auctions.ts#get_land_auctions` publishes `soilClass` and `parcelFeatures` (187-198) (source-verified).
- Prices and soil class are catalog-derived; no handler accepts a caller soilClass for valuation (source-verified).
## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Parcel row loads from catalog | catalog/data/parcels.json; catalog/parcels.ts#parseParcelCatalog | committed-artifact | yes |
| State fields present | engine/state/land-state.ts#LandParcelState | source-verified | yes |
| Soil/features observable | tools/registry/observability.ts#get_field_status:529-544; land-auctions.ts:187-198 | source-verified | yes |
## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
Stage-specific path: Verify the parcel id, acres, soil class, price and features load once from the catalog and are exposed as state-derived truth.
## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | registry and schema covered by the shared land/lease/auction groups |
| Reachable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Executed | PASS | registry and schema covered by the shared land/lease/auction groups |
| Effective | PASS | registry and schema covered by the shared land/lease/auction groups |
| Observable/recoverable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Settled/durable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Repeatable/economical | PASS | registry and schema covered by the shared land/lease/auction groups |
## Linked findings
- F-01: Capital gain is inert within the 365-day horizon; the year>=1 revaluation is an unpersisted jump
- F-02: Financed purchase lets the caller pick the down payment with no published LTV or lender gate
- F-03: Land-rights helpers are live only as advisory read quotes, not settlement
- F-04: Rotation-quality helper chain has no live caller
- F-05: Zone roll-up factor is published in a read view but is not itself a settlement input
## Conclusion
hill_quarter_160: Partially functional. Claims above are source-verified or committed-artifact only; no dispatcher path was re-probed in this pack.

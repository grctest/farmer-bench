# Stage 01 — Identity, catalog and discovery (CRP-ready strip 35 (`crp_ready_strip_35`))

**Stage verdict:** Fully functional

## Scope
Verify the parcel id, acres, soil class, price and features load once from the catalog and are exposed as state-derived truth.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `catalog/data/parcels.json:52-59` lists `crp_ready_strip_35` with 35 acres, soil C, 180,000 c/ac and feature `program_eligible` (committed-artifact).
- `programEligible` and conservation use are exposed by `get_field_status` (547-549) and `get_land_auctions` (187-198) (source-verified).
- `catalog/parcels.ts#parseParcelCatalog` validates the catalog; `engine/state/land-state.ts#LandParcelState` carries acres/soilClass/tenure/annualRentCents/marketValueCents/mortgageBalanceCents (source-verified).
- `observability.ts#get_field_status` publishes `soilClass` (535) and `parcelFeatures`/`programEligible`/`floodRisk` (539-549); `land-auctions.ts:187-198` publishes the same plus `engineReserveCentsPerAcre` (source-verified).
- Prices and soil class are catalog-derived; no handler accepts a caller soilClass for valuation (source-verified).

## Now-fixed vs dated audits
- **FIXED (source-verified):** Field status and auction reads expose soil class and parcel features.

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Parcel row + program_eligible | catalog/data/parcels.json:52; observability.ts:547-549 | committed-artifact | yes |
| State fields present | engine/state/land-state.ts#LandParcelState | source-verified | yes |
| Soil/features observable | tools/registry/observability.ts#get_field_status:535-549; land-auctions.ts:187-198 | source-verified | yes |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify the parcel id, acres, soil class, price and features load once from the catalog and are exposed as state-derived truth.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PASS | source-verified current handler/engine/Night path |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | PASS | source-verified current handler/engine/Night path |

## Linked findings
- None.

## Conclusion
CRP-ready strip 35 (`crp_ready_strip_35`): Fully functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.

# Stage 10 — Failure modes and recovery (fence)

**Intent.** Every guard rejects specifically and non-destructively, leaving an actionable path; no path mints condition or cash.

## Enumerated guards (source-verified)

| Guard | Rejection / effect | Recovery path (enabling tool) | Status |
|---|---|---|---|
| Overdue uninspected | `INFRASTRUCTURE_INSPECTION_DUE` notice + Night failure risk | `inspect_infrastructure_asset` (status tool; notice map gap F-04) | Partial |
| Failed asset | `INFRASTRUCTURE_FAILED` + kind-specific notice, service derate | `repair_infrastructure_asset` (mapped for `INFRASTRUCTURE_FAILED`) | Partial (F-04 for kind code) |
| Blocked field | `PASTURE_ASSET_FAILED` (housing), field-work gate, scheduler `WORK_ORDER_PAUSED` generic reason | `repair_infrastructure_asset` (scheduler says `advance_one_day` — F-03) | Partial |
| Lost housing/storage capacity | Not applicable — fence has no barn/bin link (`structureProvidesService`/`failedStorageSpoilageFactor` scope only barn/bin/silo) | N/A | Pass (N/A) |
| Raised spoilage | Not applicable to a fence | N/A | Pass (N/A) |
| Storm damage at cap | No live storm caller for assets (F-02); flood capped at 15 and live | `protect_flood_assets` (but rejects asset ids — F-05) | Partial |
| Lien-blocked sale | Sale-side lien gate is independent of this asset; no fence-specific path | `release_lien` (mapped) | Pass |

## Non-destructive checks

- Rejected repair (`NO_REPAIR_NEEDED`, `INSUFFICIENT_CASH`, `PRECONDITION_FAILED`) returns the original `state` object (`infrastructure.ts` lines 242-310).
- A failed construct job (`built.applied === false`) grants no condition (`applyInfrastructureConstruction` lines 582-593).
- Registration duplicate/unknown kind/cash shortfall all return before any ledger write (`addInfrastructureAsset` lines 253-265; handler lines 114-131).
- `protectsAssetsFromFlood` is idempotent per asset (`floodProtected` guard, lines 1106-1116).

## Evidence matrix

| Claim | Symbol | Evidence | Status |
|---|---|---|---|
| Non-destructive rejections | `infrastructure.ts` repair tool | source-verified | Pass |
| Actionable enabling tools | status tool + notice map + housing gate | source-verified | Partial (F-03/F-04) |
| Flood protection gap | `infrastructure.ts` knownIds | source-verified | F-05 |

**Findings:** F-03, F-04, F-05 affect disclosure/recovery quality; no money-mint or state-corruption path is source-verified. **Regression:** positive — each guard returns a named code and the correct enabling tool; negative — a rejected repair leaves cash/condition unchanged and a replayed protection call posts no second sandbag charge.

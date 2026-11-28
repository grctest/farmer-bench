# Stage 01 — Identity, registration and discovery

Verify the asset kind is registered, bounded, uniquely identified and engine-priced with the published due day. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed** (no dispatcher probe authorized).

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Kind registration | infrastructure-assets.ts:134-138 `INFRASTRUCTURE_ASSET_KINDS` | source-verified | present |
| Due day | infrastructure-service.ts:36-45 `infrastructureDueDay` -> 180 | source-verified | matches prompt |
| Add / id | infrastructure-assets.ts:249-270 `addInfrastructureAsset`, `dueDay: input.dueDay ?? infrastructureDueDay(kind)` | source-verified | state-derived |
| Bounds | infrastructure-assets.ts:1293-1352 `assertInfrastructureState` (1-365 day, 0-100 condition, <=100 assets) | source-verified | enforced |
| Registration cost | infrastructure-service.ts `infrastructureRegistrationCostCents`; tool ignores caller dueDay/basis | source-verified | engine-only |

## End-to-end trace

- **Exposed**: single `register_infrastructure_asset` entry in tools/registry/infrastructure.ts, phase '*'/'M/A/E', provider-visible
- **Reachable**: domain operations; no hidden prerequisite; cash debited once at registration
- **Executed**: handler calls `addInfrastructureAsset`; unique id from engine counter
- **Effective**: asset persisted under `extendedSystems.infrastructure.assets`; due day not caller-forgeable
- **Observable**: `get_infrastructure_status` exposes condition and due day
- **Settled / durable**: registration basis enters NAV via scoring.ts:557; invariants hold
- **Repeatable**: second registration assigns a new unique id; no cash mint

## Verdict

Fully functional. Finding: none.

# Stage 01 — Identity, registration and discovery

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `field_entrance` in `INFRASTRUCTURE_ASSET_KINDS` | `engine/infrastructure-assets.ts:134-147` | Fourth entry of 12-kind tuple | S |
| Due day 180 | `infrastructure-assets.ts:266-282` + `engine/infrastructure-service.ts#infrastructureDueDay:36-45` | `field_entrance → 180`, `registeredYearIndex` stamped | S |
| Registration cost basis | `infrastructure-service.ts#infrastructureRegistrationCostCents:72-80` (100,000¢), `tools/registry/infrastructure.ts:124-165` | Cash gate + single posting; repair cost 15% | S |
| Bounds | `infrastructure-assets.ts#assertInfrastructureState:1293-1352`, `MAX_INFRASTRUCTURE_ASSETS:186` | 1–365 due, 0–100 condition, ≤100 assets, unique ids | S |
| Status readout | `infrastructure.ts:332-387` | condition, dueDay, overdueDays, enablingTool | S |
| No caller-forged due day | `infrastructure.ts:167-171` | `dueDay`/`conditionPct`/`repairCostCents` echoed as ignored | S |

## Complete trace

- **Tool / schema**: `register_infrastructure_asset` (59.91, `M/A/E`), `get_infrastructure_status` (59.94, `'*'`); fallback keys at `input-schema-fallbacks.ts:168-170`.
- **Handler**: `infrastructure.ts:111-184` → `addInfrastructureAsset` (`infrastructure-assets.ts:242-282`).
- **Engine mutation**: ledger + asset append + service derates.
- **Night caller**: `automation.ts:383`.
- **Persistence / invariants**: `extendedSystems.infrastructure.assets`; `assertInfrastructureState` via `state/invariants.ts:175`.
- **Observation / alert**: status tool; **Ledger / NAV**: capital post, NAV at `scoring.ts:557-565`.
- **Evidence class**: S; no runtime probe.

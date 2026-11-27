# Stage 01 — Identity, registration and discovery

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `INFRASTRUCTURE_ASSET_KINDS` includes `culvert` | `engine/infrastructure-assets.ts:134-147` | `culvert` is second entry of the 12-kind tuple | S |
| `dueDay = input.dueDay ?? infrastructureDueDay(kind)` = 120 | `infrastructure-assets.ts:266-282`; `engine/infrastructure-service.ts#infrastructureDueDay:36-45` | `culvert → 120`; `registeredYearIndex` stamped at `272` | S |
| Registration cost at published basis | `infrastructure-service.ts#infrastructureRegistrationCostCents:72-80` (100,000¢); handler `tools/registry/infrastructure.ts:124-165` | Cash gate, one `structures`/`cash` posting, repair cost 15% of basis | S |
| Bounds 1–365, 0–100, ≤100 assets | `infrastructure-assets.ts#assertInfrastructureState:1293-1352`, `MAX_INFRASTRUCTURE_ASSETS:186` | Unique ids, valid kind, known field, paired date stamps | S |
| `get_infrastructure_status` exposes condition/due day | `tools/registry/infrastructure.ts:332-387` | Full asset row plus `overdueDays`, `daysUntilDue`, `enablingTool` | S |
| No caller-forged due day | `infrastructure.ts:167-171` | `dueDay`/`conditionPct`/`repairCostCents` echoed as `ignoredArgs`; engine sets values | S |

## Complete trace

- **Tool / schema**: `register_infrastructure_asset` (59.91, `operations`, `M/A/E`), `get_infrastructure_status` (59.94, `'*'`); fallback keys at `tools/input-schema-fallbacks.ts:168-170`.
- **Handler**: `infrastructure.ts:111-184` → `addInfrastructureAsset` (`infrastructure-assets.ts:242-282`) → `applyInfrastructureServiceDerates`.
- **Engine mutation**: ledger + asset append; service derates persisted.
- **Scheduler / Night caller**: none at registration; Night at `automation.ts:383`.
- **Persisted state / invariants**: `extendedSystems.infrastructure.assets`; `assertInfrastructureState` via `state/invariants.ts:175`.
- **Observation / alert**: `get_infrastructure_status`.
- **Ledger / NAV**: single capital posting; NAV at `scoring.ts:557-565`.
- **Evidence class**: S; no runtime probe.

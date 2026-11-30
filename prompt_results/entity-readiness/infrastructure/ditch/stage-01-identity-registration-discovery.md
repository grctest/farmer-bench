# Stage 1 — Identity, registration and discovery (`ditch`)

Verdict: **Fully functional**. Evidence: **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Current source symbol | Result |
|---|---|---|
| Exposed | `infrastructureToolEntries` → `register_infrastructure_asset` (registry/infrastructure.ts:101-186); single name in `TOOL_REGISTRY` (registry.ts:579-645) | Pass |
| Schema | `input-schema-fallbacks.ts:174` requires `assetId`/`kind`; ignored economics keys echoed (infrastructure.ts:167-171) | Pass |
| Engine | `INFRASTRUCTURE_ASSET_KINDS` includes `ditch` (infrastructure-assets.ts:137-151) | Pass |
| Bounds | `assertInfrastructureState` (1543-1603): unique id, 1..365 due day, 0..100 condition, ≤100 assets | Pass |
| Discovery | `get_infrastructure_status` (infrastructure.ts:335-387) | Pass |

## Complete trace

- **Public tool/action + schema**: `register_infrastructure_asset` / `register_infrastructure` (M/A/E). `assetId` optional (defaults `<kind>-<day>`), `kind` required, `fieldId` optional; caller `conditionPct`/`dueDay`/`repairCostCents` are ignored and reported in `ignoredArgs`.
- **Registration/availability predicate**: provider-visible, non-placeholder; no livestock/domain gate; `operations` domain.
- **Handler**: validates kind, derives cost `infrastructureRegistrationCostCents('ditch') = 100,000c` (infrastructure-service.ts:77-86), checks cash, posts `structures` debit / `cash` credit, calls `addInfrastructureAsset`.
- **Engine mutation**: `addInfrastructureAsset` (infrastructure-assets.ts:490-530) sets `dueDay = input.dueDay ?? infrastructureDueDay('ditch') = 90`, `registeredYearIndex`, and `conditionPct: 80` from the tool; duplicate id raises `RangeError`.
- **Scheduler/Night caller**: none at registration; Night consumer is `advanceInfrastructureNight` via `automation.ts:385`.
- **Persisted state/invariants**: `extendedSystems.infrastructure.assets`; validated by `assertInfrastructureState` on tick/persisted reads.
- **Observation/alert**: status tool discloses condition, dueDay, overdueDays, serviceFactor and enabling tool.
- **Ledger/NAV**: 100,000c cash debit; NAV sub-bucket prices condition (see DIT-06).
- **Exact source symbols**: `infrastructureToolEntries`, `addInfrastructureAsset`, `infrastructureDueDay`, `assertInfrastructureState`, `get_infrastructure_status`.
- **Evidence class**: source-verified; runtime not re-probed.

## Finding

None at this stage. Caller cannot forge a longer due day (handler ignores the key; engine derives from kind).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `INFRASTRUCTURE_ASSET_KINDS`, `register_infrastructure_asset (conditionPct:100)`. No dispatcher probe, live provider, `bun test` or full suite was run.

# Stage 1: Identity, registration and discovery

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe re-run).

Persona: seed `'3'`, ruleset `standard`, opening `standard`, horizon 365 days / 1,460 ticks. Runtime behavior not re-probed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | Exactly one registry entry group `infrastructureToolEntries` (`tools/registry.ts:60,180`); `TOOL_BY_NAME` throws on duplicate at construction (`registry.ts:908-917`); all entries have `placeholder !== true` so `providerVisibleTools` admits them (`registry.ts:962-970`). |
| Reachable | PASS | `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset` declare phase `M/A/E`; `get_infrastructure_status` declares `'*'`; no domain prerequisite hides them (`registry.ts#availableToolsForState:1054-1079`). |
| Executed | PASS | Handler posts cash, then calls `addInfrastructureAsset` (`registry/infrastructure.ts:183-247`). |
| Effective | PASS | Asset persisted with `conditionPct:100`, engine-derived `dueDay`, `repairCostCents` and `registeredYearIndex`; service derates applied through `applyInfrastructureServiceDerates`. |
| Observable and recoverable | PASS | `get_infrastructure_status` returns the full persisted record with `overdueDays`, `daysUntilDue`, `enablingTool` and `serviceFactor` (`registry/infrastructure.ts:418-470`). |
| Settled and durable | PASS | Balanced `structures`/`cash` ledger posting; `assertInfrastructureState` bounds id, kind, field, 0–100 condition, 1–365 due day, ≤100 assets (`infrastructure-assets.ts:3021-3090`); called from `invariants.ts:233`. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed 365-day run executed (source-only audit). |

## Complete trace

- **Public tool / action / schema.** `register_infrastructure_asset` = `{ name, domain:'operations', action:'register_infrastructure', phase:'M/A/E' }` at `src/farmbench/tools/registry/infrastructure.ts:135-141`; required args `assetId|asset_id` and `kind` (`tools/registry.ts:583`), generated provider schema keys `assetId, asset_id, kind` plus common keys including `fieldId` (`input-schema-fallbacks.ts:184,1401-1420,1199-1268`). `get_infrastructure_status` (`registry/infrastructure.ts:418-423`) is read-only, phase `'*'`.
- **Registration & availability predicate.** `order:59.91` in the single `infrastructureToolEntries` array; `TOOL_REGISTRY` sorts and asserts name uniqueness; `providerVisibleTools()` admits it; `availableToolsForState()` filters by phase only for this tool (no `available`/`prerequisite` predicate).
- **Handler.** Validates `kind` against `INFRASTRUCTURE_ASSET_KINDS`, rejects unknown `fieldId` with `UNKNOWN_FIELD`, refuses a full inventory with `RECORD_CAP_EXCEEDED` and insufficient cash with `INSUFFICIENT_CASH`; ignores caller `conditionPct`, `dueDay`, `repairCostCents` and echoes them in `ignoredArgs` (`registry/infrastructure.ts:142-247`).
- **Engine mutation.** `addInfrastructureAsset` (`infrastructure-assets.ts:730-781`): rejects unknown kind, duplicate id, ≥`MAX_INFRASTRUCTURE_ASSETS`(100), unknown field and non-integer/negative repair cost; writes `conditionPct: condition(input.conditionPct)`, `dueDay: input.dueDay ?? infrastructureDueDay(input.kind)`, `registeredYearIndex: state.clock.yearIndex`, then `applyInfrastructureServiceDerates`.
- **Scheduler/Night caller.** Not a scheduler path; registration is a synchronous tool mutation. The resulting asset is consumed by `advanceInfrastructureNight` from `runNightAutomations` (`automation.ts:556`, called by `scheduler/index.ts:2309`).
- **Persisted state & invariants.** `state.extendedSystems.infrastructure.assets[]` of `InfrastructureAssetState` (`infrastructure-assets.ts:183-214`). `assertInfrastructureState` enforces the bounds and is invoked from `assertStateInvariants` (`invariants.ts:31,233`).
- **Observation/alert.** `get_infrastructure_status` projects condition, due day (spread), `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable` and, for a field-scoped asset, the blocking code/ids/kinds (`registry/infrastructure.ts:424-468`).
- **Ledger/NAV settlement.** Registration posts `costCents = infrastructureRegistrationCostCents('field_entrance') = 100_000` as `structures debit / cash credit` (`registry/infrastructure.ts:183-212`; `infrastructure-service.ts:69-78` with the 100,000-cents default at line 77). NAV carries it once through `infrastructureAssetNavValueCents` (`scoring-nav-helpers.ts:27-40`).
- **Exact source symbols.** `INFRASTRUCTURE_ASSET_KINDS` (`infrastructure-assets.ts:162-176`, `field_entrance` at 166); `INFRASTRUCTURE_ASSET_KINDS` record `field_entrance` due 180 (`infrastructure-service.ts:41-55`, line 45); `infrastructureDueDay` (`infrastructure-service.ts:58-60`); `infrastructureRegistrationCostCents` (`infrastructure-service.ts:69-78`); `MAX_INFRASTRUCTURE_ASSETS = 100` (`infrastructure-assets.ts:279`); `addInfrastructureAsset` (`infrastructure-assets.ts:730`); `assertInfrastructureState` (`infrastructure-assets.ts:3021`); `get_infrastructure_status` (`registry/infrastructure.ts:418`).

## Entity-specific checks

- `INFRASTRUCTURE_ASSET_KINDS` includes `field_entrance` — PASS.
- `infrastructureDueDay('field_entrance') === 180`; the tool passes that engine value and ignores a caller `dueDay` (echoed in `ignoredArgs`) — PASS. No live caller can forge a longer due day: the only other direct `addInfrastructureAsset` caller is `buildGrainBinStructure` (`infrastructure-assets.ts:884-889`), a `grain_bin`, and it supplies no `dueDay`.
- Registration cost is engine-quoted at the published 100,000-cent basis for non-bin/silo/cooler kinds — PASS.
- `assertInfrastructureState` bounds due day 1–365, condition 0–100 and ≤100 assets — PASS.
- Ids are unique: `addInfrastructureAsset` throws on a duplicate id; the tool's default id is `${kind}-${day}` so two same-kind registrations on one day require explicit unique ids — PASS (fails safely).
- `get_infrastructure_status` exposes condition and due day — PASS.

## Findings

No stage-specific finding. Open items are in [findings-and-fixes.md](findings-and-fixes.md).

## Resolved since prior audit

- Registration records `conditionPct:100`, closing the cash/NAV asymmetry — verified at `registry/infrastructure.ts:225` (source-verified).

Back to the [pack index](README.md).

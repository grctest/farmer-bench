# Stage 1: Identity, registration and discovery

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_infrastructure_status` each registered once, provider-visible, no placeholder/shadow |
| Reachable | PASS | `phase: 'M/A/E'` for mutations, `'*'` for the status read; no domain/prerequisite gate; cash and field-id checks are explicit |
| Executed | PASS | handler → `postLedgerEntry` → `addInfrastructureAsset` → `installGenerator` for a generator |
| Effective | PASS | persisted `InfrastructureAssetState` with condition 100, due day 100, published repair cost, 20 kW / 100 L power seam |
| Observable and recoverable | PASS | `get_infrastructure_status` discloses condition, due day, overdue, enabled tool; `get_power_status` discloses fuel |
| Settled and durable | PASS | ledger debit `structures` / credit `cash`, cash recomputed from ledger, invariant-checked at night close |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed; source arithmetic only |

## Complete trace (source-verified)

- **Public tool / action + exact schema.** `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` order 59.91 `name: 'register_infrastructure_asset'`, `domain: 'operations'`, `action: 'register_infrastructure'`, `phase: 'M/A/E'`. Description advertises `kind`, `assetId`, `fieldId`; caller `conditionPct`/`dueDay`/`repairCostCents` are ignored and echoed in `ignoredArgs`. Provider keys from `src/farmbench/tools/input-schema-fallbacks.json#tools.register_infrastructure_asset` include `assetId`/`asset_id`, `kind`, `fieldId`, `conditionPct`, `dueDay`, `repairCostCents`; `normalizeToolArgKeys` mirrors snake/camel aliases. Read tool `get_infrastructure_status` (order 59.94, `phase: '*'`) is schema-less read-only with the standard identity/filter/paging keys.
- **Registration and availability predicate.** `src/farmbench/tools/registry.ts#TOOL_BY_NAME` throws on duplicate names; `#providerVisibleTools` and `#availableToolsForState` admit these tools by phase only (no `available`/`prerequisite` predicate). No `placeholder: true` on any generator tool.
- **Handler.** `infrastructure.ts:142–255` validates `kind` against `INFRASTRUCTURE_ASSET_KINDS`, resolves `id = assetId || generator-<day>`, checks field existence, `MAX_INFRASTRUCTURE_ASSETS`, and `state.finance.cashCents >= costCents`, then posts the ledger and calls `addInfrastructureAsset(funded, {... conditionPct:100, dueDay: infrastructureDueDay(kind), repairCostCents: max(1, round(cost*0.15))})`; for `generator` it calls `installGenerator(registered, GENERATOR_REGISTRATION_KW, GENERATOR_REGISTRATION_FUEL_L)`. `catch` returns the *original* `state`, so a failed registration never posts cash.
- **Engine mutation.** `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` (162–176) includes `'generator'`; `#addInfrastructureAsset` (730–781) rejects unknown kind, duplicate id, over-cap inventory, unknown field, non-integer negative repair cost; sets `registeredYearIndex` and `dueDay: input.dueDay ?? infrastructureDueDay(kind)`; `#infrastructure-service.ts#INSPECTION_DUE_DAY.generator = 100` (53) and `#infrastructureRegistrationCostCents('generator') = 100_000` (69–78). `src/farmbench/engine/power-system.ts#installGenerator` (477–521) adds 20 kW (`GENERATOR_REGISTRATION_KW`, 103) and 100 L (`GENERATOR_REGISTRATION_FUEL_L`, 104), sets `autoTransfer: true`, preserves grid/outage/export state, and calls `#applyPowerAvailabilityBucket`.
- **Scheduler/Night caller.** None at registration; the asset is consumed by Night via `automation.ts#runNightAutomations`.
- **Persisted state and invariants.** `InfrastructureAssetState` (183–214) and `InfrastructureState.assets` (217–221) under `extendedSystems.infrastructure`; `PowerState` under `extendedSystems.power`. `#assertInfrastructureState` (3021–3164) bounds `dueDay` to 1..365 safe integer, `condition()` to 0..100, `repairCostCents` non-negative safe integer, asset count ≤ `MAX_INFRASTRUCTURE_ASSETS` (100), unique non-empty ids, valid field/kind references, paired inspection and failure dates. Called from `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (233), reached from `#runTick` (`tick.ts:83–120`) at night close and on snapshot reads.
- **Observation/alert.** `get_infrastructure_status` (infrastructure.ts:424–468) maps every asset to `{...asset, overdueDays, daysUntilDue, enablingTool, serviceFactor, serviceAvailable}`. `get_power_status` (operations.ts:976–1043) exposes `generatorKw`, `generatorFuelL`, `autoTransfer`.
- **Ledger/NAV settlement.** Single registration posting `structures` debit / `cash` credit; `finance.cashCents = accountBalanceCents(ledger,'cash')`. NAV carries the paid basis via `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents` (registration cost × condition), folded into `structures` by `scoring.ts#collectRawSums` (788, 795).

## Entity-specific checks

- `generator` is in `INFRASTRUCTURE_ASSET_KINDS`; `infrastructureDueDay('generator') = 100`; registration cost is the published 100,000c basis (1,000.00 dollars), repair cost 15,000c derived from `cost × 0.15`.
- Id uniqueness: `addInfrastructureAsset` throws on duplicate id; the default `generator-<day>` id means two same-day registrations without explicit `assetId` collide and are refused non-destructively — an agent can supply `assetId` (schema admits it).
- No caller can forge a longer due day: the handler ignores `dueDay` and passes `infrastructureDueDay(kind)`; `assertInfrastructureState` bounds any persisted `dueDay` to 1..365. Source-verified.

## Findings

- No stage-specific finding. Related: GN-03 (observation rows thinner than status) is recorded in stage 8; GN-01/GN-02 are not registration defects.

Back to the [pack index](README.md).

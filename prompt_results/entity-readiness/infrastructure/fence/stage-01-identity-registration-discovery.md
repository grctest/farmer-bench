# Stage 01 — Identity, registration and discovery (fence)

**Intent.** One `fence` asset is a bounded, uniquely identified, provider-visible infrastructure asset with a 140-day due day and a published registration cost.

## End-to-end trace

| Gate | Current source (source-verified) | Result |
|---|---|---|
| Public tool / schema | `register_infrastructure_asset` (`tools/registry/infrastructure.ts`, order 59.91, domain `operations`, action `register_infrastructure`, phase `M/A/E`). No hand-written schema; fallback `tools/input-schema-fallbacks.json#tools.register_infrastructure_asset` over-advertises `conditionPct`/`dueDay`/`repairCostCents` (F-06) | Pass with drift |
| Registration + availability | One entry in `infrastructureToolEntries`; provider-visible through `TOOL_REGISTRY`; cash gate `state.finance.cashCents >= costCents` -> `INSUFFICIENT_CASH` | Pass |
| Handler | Validates `kind` against `INFRASTRUCTURE_ASSET_KINDS`, derives `costCents = infrastructureRegistrationCostCents(kind)`, id defaults to `${kind}-${state.clock.day}`, posts one `structures`/`cash` ledger pair, calls `addInfrastructureAsset` with `conditionPct: 80`, `dueDay: infrastructureDueDay(kind)` | Pass |
| Engine mutation | `engine/infrastructure-assets.ts#addInfrastructureAsset`: rejects unknown kind and duplicate id, bounds `repairCostCents` to non-negative integer, stamps `registeredYearIndex`, applies service derates | Pass |
| Persisted state / invariants | `assertInfrastructureState`: 1-365 due day, 0-100 condition, <= 100 assets, unique ids, known field refs; caller values for condition/due/cost are ignored and echoed in `ignoredArgs` | Pass |
| Observation | `get_infrastructure_status` (phase `*`) maps every asset with due day, `daysUntilDue`, `overdueDays`, `enablingTool`, `serviceFactor` | Pass |
| Ledger / NAV | Registration debits cash 100,000c; NAV bucket prices `basis * 80/100` -> ~20,000c opening shortfall (F-07) | Partial |

## Evidence matrix

| Claim | Symbol | Evidence | Status |
|---|---|---|---|
| `fence` is a registered kind | `engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` (line 139) | source-verified | Pass |
| Due day = 140 | `engine/infrastructure-service.ts#infrastructureDueDay` (`case 'fence'`) | source-verified | Pass |
| Basis = 100,000c | `engine/infrastructure-service.ts#infrastructureRegistrationCostCents` | source-verified | Pass |
| Unique id + bounds | `assertInfrastructureState` (lines 1293-1353) | source-verified | Pass |
| No caller-forged due day | handler lines 158-171 (`ignoredArgs`) | source-verified | Pass |
| Schema drift | fallback JSON + handler `ignoredArgs` | source-verified | F-06 |

**Findings:** F-06 (Low), F-07 (Medium). **Regression:** positive — register with a valid `kind:'fence'` -> exactly one asset, cash debited once, status shows due day 140; negative — duplicate id, unknown kind, forged `dueDay`, or insufficient cash -> specific rejection with no state/cash change.

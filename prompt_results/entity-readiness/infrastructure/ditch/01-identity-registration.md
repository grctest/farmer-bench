# Stage 1: Identity, registration and discovery

**Stage verdict: Fully functional (source-verified).** No runtime probe was performed.

## Persona / frame

Seed `ditch-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days. Entity: one `ditch` asset (drainage conveyance), due day 90.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | One `ditch` entry in `INFRASTRUCTURE_ASSET_KINDS`; `register_infrastructure_asset` / `get_infrastructure_status` registered once, provider-visible. |
| Reachable | PASS | Known kind, existing/unset `fieldId`, cash ≥ cost, inventory < cap; no caller-forged economics admitted. |
| Executed | PASS | Handler posts ledger then calls `addInfrastructureAsset`, which returns the replacement state. |
| Effective | PASS | `conditionPct:100`, due day 90, repair cost 15,000c, unique id, cash -100,000c, NAV +100,000c basis. |
| Observable and recoverable | PASS | Status tool publishes condition, due day, repair cost, enabling tool; duplicate/insufficient-cash codes are specific and non-destructive. |
| Settled and durable | PASS | Balanced `structures`/`cash` posting; `assertInfrastructureState` bounds inventory at the invariant gate. |
| Repeatable and economical | Not re-probed | No fixed-seed run executed (source-only). |

## Complete trace

- **Public tool / action + schema.** `register_infrastructure_asset` / `action: 'register_infrastructure'` (domain `operations`, phase `M/A/E`) at `src/farmbench/tools/registry/infrastructure.ts:135`; reads `kind`, `assetId`, `fieldId`; caller `conditionPct`, `dueDay`, `repairCostCents` are ignored and returned in `ignoredArgs` (lines 238–247). `get_infrastructure_status` / `action: 'get_infrastructure'`, phase `'*'` (line 418). Schema parity: `fallbackArgKeysFor` / `toolArgSchema` derive provider keys from handler reads (`lat.md/tool-catalog.md#Provider schema surface`).
- **Registration and availability predicate.** `TOOL_REGISTRY` built once; `availableToolsForState` filters by phase/domain; no placeholder/shadow registration for these names (`lat.md/tools.md#Tool registry`). No special opening-state prerequisite: the asset inventory is an optional seam, absent by default.
- **Handler.** Lines 142–255: validates kind against `INFRASTRUCTURE_ASSET_KINDS`, field id against `state.fields`, cap `MAX_INFRASTRUCTURE_ASSETS = 100`, cash against `infrastructureRegistrationCostCents`, then posts `structures` debit / `cash` credit 100,000c (`infrastructure-service.ts:69`, default branch) and calls `addInfrastructureAsset` with `conditionPct: 100`, `dueDay: infrastructureDueDay('ditch')` (90), `repairCostCents: Math.max(1, round(cost*0.15))` = 15,000c.
- **Engine mutation.** `src/farmbench/engine/infrastructure-assets.ts#addInfrastructureAsset` (730): rejects unknown kind, duplicate id (745), cap (748), unknown field (753), non-integer/negative repair cost (759); builds the asset with `registeredYearIndex: state.clock.yearIndex` (771) and calls `applyInfrastructureServiceDerates` (774).
- **Scheduler / Night caller.** None at registration; subsequent Night consumer is `advanceInfrastructureNight` (see Stage 3).
- **Persisted state and invariants.** `extendedSystems.infrastructure.assets[]`; `assertInfrastructureState` (3021) is called by `src/farmbench/engine/state/invariants.ts:233`, enforcing id uniqueness, known kind, known field, condition 0–100, due day 1–365 safe integer, repair cost non-negative safe integer, and paired inspection/failure dates.
- **Observation / alert.** `get_infrastructure_status` (418) publishes `...asset`, `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable`; `projectAssetWatch` (observe-views.ts:2544) adds a bounded asset-watch row (see Stage 8).
- **Ledger / NAV settlement.** `postLedgerEntry` posts 100,000c to `structures`/`cash`; `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` (27) prices basis × condition/100, so a newly registered ditch adds 100,000c to the `structures` bucket exactly once (`scoring.ts:788–796`).
- **Evidence class.** source-verified throughout; no runtime probe.

## Entity-specific checks (ditch)

- `INFRASTRUCTURE_ASSET_KINDS` includes `ditch` (infrastructure-assets.ts:163); `infrastructureDueDay('ditch') === 90` (`INSPECTION_DUE_DAY.ditch:90`, infrastructure-service.ts:42); `infrastructureRegistrationCostCents('ditch') === 100_000` (line 77 default).
- `addInfrastructureAsset` sets `dueDay = input.dueDay ?? infrastructureDueDay(kind)` (769); the public handler always passes the engine-derived 90 (line 226) and ignores a caller-supplied longer due day, so no caller can forge it.
- Condition starts at 100 (`conditionPct: 100`, line 225) so cash paid equals NAV basis added — no registration-time cash/NAV asymmetry.
- Id uniqueness: handler default id `${kind}-${day}` plus engine duplicate-id RangeError (745) caught as `VALIDATION_ERROR` with original state (lines 248–253); no double registration.

## Resolved since prior audit

- Confirmed current: registration records `conditionPct: 100` (registry/infrastructure.ts:225), closing the cash/NAV asymmetry noted in the remediation notes. Not re-reported as open.

## Findings

- No stage-specific finding. Pack-wide items are in `findings-and-fixes.md`.

Back to the [pack index](README.md).

# Stage 1: Identity, registration and discovery

**Stage verdict: Fully functional (source-verified).** One registry entry, one published due day (150), bounded/unique identity, engine-quoted cost, correct phase/domain and provider visibility. No runtime probe was performed.

## Persona / frame

Seed `lane-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days. Question: is `lane` a bounded, uniquely identified, registered asset whose due day cannot be forged by a caller?

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_infrastructure_status` registered once via `infrastructureToolEntries` (spread once at `tools/registry.ts:180`); provider-visible (`providerVisibleTools` at 968–970 filters only `placeholder`/`agentSafe`); `lane` in `INFRASTRUCTURE_ASSET_KINDS`. |
| Reachable | PASS | Phase `M/A/E` for mutations, `'*'` for status; no domain prerequisite or hidden state; registration requires cash (`INSUFFICIENT_CASH` → `borrow_operating_line`) and a real field id. |
| Executed | PASS | Handler posts a single capital ledger entry then calls `addInfrastructureAsset`; engine enforces kind, id uniqueness, field existence, cost and count caps. |
| Effective | PASS | Persisted asset carries `conditionPct:100`, `dueDay:150`, `repairCostCents:15_000`, `registeredYearIndex`; NAV structures bucket gains the registration basis once. |
| Observable and recoverable | PASS | `get_infrastructure_status` publishes id, kind, condition, due day, overdue days, next enabling tool; rejection codes specific (`UNKNOWN_FIELD`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_CASH`, `VALIDATION_ERROR`). |
| Settled and durable | PASS | Ledger debit `structures` / credit `cash`, `finance.cashCents` re-derived from ledger; `assertInfrastructureState` bounds and uniqueness in the hub. |
| Repeatable and economical | Not re-probed | No fixed-seed dispatcher run was executed; economics reported in stage 11. |

## Complete trace

- **Public tool / action + schema.** `tools/registry/infrastructure.ts#infrastructureToolEntries` order 59.91 `register_infrastructure_asset` (domain `operations`, action `register_infrastructure`, phase `M/A/E`). Description names every kind and states caller `conditionPct`/`dueDay`/`repairCostCents` are ignored and echoed. Provider aliases: `tools/registry.ts:583` admits `assetId`/`asset_id`/`kind`; `input-schema-fallbacks.ts:184` and the generated schema (`input-schema-fallbacks.json`) admit `fieldId`/`field_id` (plus the ignored keys). Read tool `get_infrastructure_status` (order 59.94, phase `'*'`).
- **Registration / availability predicate.** `availableToolsForState` (`tools/registry.ts:1054–1088`) filters by phase, `available`/`prerequisite`, external-labor and livestock-only sets; infrastructure tools have none of the gating predicates. `TOOL_BY_NAME` throws on duplicate registration; `infrastructureToolEntries` appears exactly once in `TOOL_REGISTRY` (`registry.ts:60,180`).
- **Handler.** `registry/infrastructure.ts:142–255`: validates the kind against `INFRASTRUCTURE_ASSET_KINDS`, defaults `id = kind-day`, validates `fieldId` against `state.fields` (`UNKNOWN_FIELD`), checks `MAX_INFRASTRUCTURE_ASSETS` (`RECORD_CAP_EXCEEDED`), checks cash (`INSUFFICIENT_CASH` → `borrow_operating_line`), posts `structures` debit / `cash` credit of `infrastructureRegistrationCostCents('lane')`, then calls `addInfrastructureAsset` with `conditionPct:100`, `dueDay: infrastructureDueDay('lane')`, `repairCostCents: max(1, round(cost*0.15))`. Ignored forged keys are echoed in `ignoredArgs` (238–242). A throw returns the **original** state, so a rejected registration never moves cash.
- **Engine mutation.** `infrastructure-assets.ts#addInfrastructureAsset` (730–781) rejects unknown kind, duplicate id, full inventory (100), unknown field and non-negative-safe-integer repair cost, then stores the asset with `registeredYearIndex = clock.yearIndex` and calls `applyInfrastructureServiceDerates`.
- **Scheduler / Night caller.** Registration is synchronous; no scheduler call. `advanceInfrastructureNight` later reads the persisted asset (stage 3).
- **Persisted state and invariants.** `InfrastructureAssetState` / `InfrastructureState` (183–221); `assertInfrastructureState` (3021–3164) checks bounded array ≤100, non-blank unique ids, known kind, known field, condition 0..100 (`condition()`), `dueDay` safe integer 1..365, non-negative repair cents, paired inspection/failure dates. Called from the invariant hub (`state/invariants.ts:233`).
- **Observation / alert.** `get_infrastructure_status` (registry 424–469) publishes `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable`.
- **Ledger / NAV settlement.** `infrastructureRegistrationCostCents('lane') = 100_000` cents (`infrastructure-service.ts:69–78`, provisional estimate branch); scoring prices the published basis at condition 100 (`scoring-nav-helpers.ts#infrastructureAssetNavValueCents` 27–40), so registration is cash-and-NAV symmetric. `repairCostCents = 15_000` is the failed-asset write-down basis.
- **Exact source symbols.** `INFRASTRUCTURE_ASSET_KINDS` (162–176), `MAX_INFRASTRUCTURE_ASSETS` (279), `addInfrastructureAsset` (730), `infrastructureDueDay` (`infrastructure-service.ts:58`, `INSPECTION_DUE_DAY.lane = 150` at line 44), `infrastructureRegistrationCostCents` (69), `assertInfrastructureState` (3021), `infrastructureToolEntries` (registry/infrastructure.ts:131).
- **Evidence class.** source-verified.

## Entity-specific checks

- `INFRASTRUCTURE_ASSET_KINDS.includes('lane')` — PASS (line 165).
- `infrastructureDueDay('lane') === 150` — PASS (line 44).
- `addInfrastructureAsset` uses `input.dueDay ?? infrastructureDueDay(kind)` (769), but the public handler always passes the engine value (226) and echoes a caller `dueDay` in `ignoredArgs` — **a caller cannot forge a longer due day**.
- Bounds 1–365 day / 0–100 condition / ≤100 assets — PASS (assert 3024–3057).
- Unique asset id — PASS (handler field/default + engine duplicate guard 745–747).
- No placeholder or shadow registration for the four tools — PASS.

## Resolved since prior audit

- Confirmed current: registration records `conditionPct:100` (`registry/infrastructure.ts:225`), closing the prior cash/NAV asymmetry.

## Findings

- No stage-specific finding; see the pack-wide findings in `findings-and-fixes.md`.

Back to the [pack index](README.md).

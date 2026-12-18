# Stage 8: Observation and alerts

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_infrastructure_status` (order 59.94, `phase:'*'`) and `get_power_status` (order 80, `phase:'*'`) are provider-visible reads |
| Reachable | PASS | both phase `'*'`, no prerequisite; schema-less/generated read keys admitted |
| Executed | PASS | handlers project persisted state and derived gates |
| Effective | PARTIAL | status tool discloses due/overdue/failed/enabling tool and fuel; observation asset rows omit several of those fields (GN-03) |
| Observable and recoverable | PASS | failure/due notices and low-reserve/outage alerts carry enabling tools |
| Settled and durable | PASS | read-only; no state mutation |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace (source-verified)

- **Public tool / action + exact schema.** `get_infrastructure_status` (infrastructure.ts:418–470) is a read with no input schema (generated read keys); `get_power_status` (operations.ts:976–1043) declares `inputSchema` via `schemaWithExtraArgs(..., {generatedKwh: {type:'number', minimum:0}})` and validates/normalizes that key.
- **Registration / availability predicate.** Both registered once; `phase:'*'`; no placeholder; `providerVisibleTools` admits them.
- **Handler.** `get_infrastructure_status` maps each asset to `{...asset, overdueDays: infrastructureOverdueDays(...), daysUntilDue, enablingTool, serviceFactor, serviceAvailable}` plus, for a field-scoped asset, `blockingCode`/`failedAssetIds`/`failedKinds`/`scope`/`enablingTool` from `infrastructureFieldGate`. `get_power_status` returns the power seam, `available`, `generatorKw/FuelL`, `autoTransfer`, installed switch conditions, `lowReserveNights`, `lowReserveAlert`, outage hazard and export quote.
- **Engine mutation.** None — read-only handlers.
- **Scheduler/Night caller.** Not a caller; observation is rebuilt per provider round by `src/farmbench/engine/observe.ts#buildObservation` (via `observe-views.ts#projectInfrastructureView` at 4523 and `#projectAssetWatch` at 2800).
- **Persisted state and invariants.** Reads `extendedSystems.infrastructure.assets[]`, `extendedSystems.power`, `extendedSystems.automationAssets`, field/notice state; no writes.
- **Observation/alert.** `observation.infrastructure.assetWatch` rows for generator: `kind:'power'`, `affects:['power']`, `serviceState` and `enablingTool` `repair_infrastructure_asset`/`inspect_infrastructure_asset`/`get_power_status` (`observe-views.ts:2444, 2462, 2515, 2588–2613`). `observation.infrastructure.power` publishes fuel/kW/reserve/paused automation (2898–2916). `lowGeneratorReserveAlert` (`power-system.ts:805–827`) is fanned into `observation.alerts` as an event with `enablingTool:'refuel_generator'` (observe-views.ts:5035, 5084–5086). Deadline/alerts in `observe-alerts.ts`: `generator_refuel` when fuel ≤ 0 (955–962), `power:outage` (1713–1720, 3239–3249), `noticeEnablingTool` map entries for `GENERATOR_LOW_RESERVE`/`POWER_UNAVAILABLE`/`INFRASTRUCTURE_FAILED` (4446–4468).
- **Ledger/NAV settlement.** None.

## Entity-specific checks

- `get_infrastructure_status` discloses each generator's `conditionPct`, `dueDay`, `overdueDays`, `daysUntilDue`, `failed`, `enablingTool` and `serviceFactor` — source-verified at infrastructure.ts:427–445.
- Night notices disclose the next enabling tool (`inspect_infrastructure_asset` when due, `repair_infrastructure_asset` when failed), and `get_power_status` discloses `lowReserveAlert` with `refuel_generator`.
- **GN-03 (Low, historical GN-STATUS-FIELD-PARITY still open):** `src/farmbench/engine/observe-views.ts#projectInfrastructureView` builds `assets[]` rows with only `{id, kind, conditionPct, dueDay, failed, floodProtected, floodProtectedThroughDay?, floodProtectedYearIndex?}` (2843–2856). It omits `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable`, `repairCostCents` and `lastInspected*` that `get_infrastructure_status` publishes for the same generator. `assetWatch` supplies condition/serviceState/enablingTool but no due day/overdue; `infrastructure.power` supplies fuel. An agent that never calls the status tool lacks a disclosed due-day countdown for its generator. Fix detail in findings-and-fixes.md.

## Findings

- GN-03 (Low) — see [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).

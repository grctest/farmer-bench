# Stage 11 — Failure modes and recovery

**Stage result: Functional with friction (source-verified).** Every named refusal is specific, occurs before money/state mutation, and leaves a recovery path. The weakest recovery hints are the scale gate (points to `get_automation_status` instead of `inspect_pivot`, IC-01), missing `fieldId` on a rule (IC-02), and the unstructured power notice (IC-07).

## Evidence matrix

| Failure | Evidence class | Code / source | Non-destructive? | Recovery path |
|---|---|---|---|---|
| Scale not met (dryland / no tracked pivot) | source-verified | `automation-assets.ts:197-199`; tool returns `currentScale`, `minScale`, `scaleBasis` (`operations.ts:802-827`) | Pass — before ledger | `inspect_pivot`/`servicePivot` (not named — IC-01), then retry |
| Cap exceeded (20 assets) | source-verified | `automation-assets.ts:200-202` | Pass | `sell_automation` (named) |
| Insufficient cash | source-verified | `automation-assets.ts:203-205` | Pass | `borrow_operating_line` (named) |
| Duplicate purchase | source-verified | `automation-assets.ts:185-196` → tool `PRECONDITION_FAILED`, reason `ALREADY_INSTALLED` | Pass | `get_automation_status` |
| Unbound / advisory rule | source-verified | non-irrigation: `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` (`automation.ts:770-808`); irrigation: rule runs without controller (IC-04) | Pass (no mutation on advisory) | `set_automation` with `assetId`; `buy_automation`; `service_automation` |
| Rule with no field | source-verified | accepted then Night `field_missing` (`automation.ts:607-617`) | No mutation, but inert | `set_automation` with `fieldId` (not named — IC-02) |
| Mismatched asset link | source-verified | accepted then tuning skipped silently (`assetForRule`, IC-03) | Pass | `set_automation` with matching field/link (not surfaced) |
| No power (grid outage, no backup) | source-verified | `automation.ts:656-682,817-834`; notice `IRRIGATION_POWER_UNAVAILABLE` | Pass — no order added | `buy_automation` generator / `refuel_generator` (message names only `buy_automation`; IC-07) |
| Worn-out asset (0%) | source-verified | `automation-assets.ts:268-290,356-379`; alert `AUTOMATION_ASSET_WORN_OUT` | Pass — skipped | `service_automation` (named) |
| Service already full | source-verified | `automation-assets.ts:556-557` → `PRECONDITION_FAILED` / `NO_REPAIR_NEEDED` | Pass | none needed |
| Service insufficient cash | source-verified | `automation-assets.ts:559-561` | Pass | earn/borrow, retry |
| No water right / expired | source-verified | `water-rights.ts:1770-1792` at completion (`NO_WATER_RIGHT` / `WATER_RIGHT_EXPIRED`) | Pass — no water/energy posted | `buy_water_right` (named) |
| Well capacity / right clamp | source-verified | `water-rights.ts:1801-1841` (`IRRIGATION_CAPACITY_CLAMPED`, `irrigation_allocation` violation) | Pass — clamps, does not overdraw | broaden right/well, retry |
| Burst pipe | source-verified | `water-rights.ts:1741-1760`; gate `PIPE_BURST_IRRIGATION_CODE` | Pass | `repair_burst_pipe` (named) |
| Failed Night execution | source-verified | `runNightAutomations` has no per-rule try/catch; unreadable state throws inside the tick. All reads use persisted bounded values and invariants guard them (`automation-effects.ts`/`automation-assets.ts`), so no known throw path is reachable from a valid state | Guarded by invariants; no rollback | `assertStateInvariants` rejects corrupted state at the tick boundary |
| No inventory/cash mint on failure | source-verified | Every refusal returns the input state before `postLedgerEntry`; the only ledger writers are purchase, service, maintenance, labour upkeep and generator fuel | Pass | — |

## Trace

- **Purchase failures** are ordered before the ledger posting: duplicate → scale → cap → cash. The tool returns `state` unchanged; it maps `ALREADY_INSTALLED` to `PRECONDITION_FAILED` and always includes `currentScale`, `minScale`, `scaleBasis` and an `enablingTool`.
- **Execution failures** are recorded as execution rows with `applied: false` and a reason (`above_threshold`, `already_scheduled`, `automation_stale`, `power_unavailable`, `field_missing`, `no_enabled_rule`, `no_execution_seam`). The irrigation branch adds the `needs_activation` row (`applied: true` for scheduling) with `enablingTool: 'activate_work_order'`, `activationTargetId` and `fieldId`.
- **Settlement failures** (right, well, burst) write a notice and call `failIrrigationOrder`, which marks the order failed with the reason; no irrigation event, right usage or energy cost is recorded.
- **Recovery** is via existing tools: `inspect_pivot`/`manage_water_ops` (uniformity), `buy_machine` (pivot), `activate_work_order` (water order), `buy_automation`/`refuel_generator` (power), `service_automation` (condition), `sell_automation` (cap), `borrow_operating_line` (cash), `buy_water_right` (water).

## Findings

- **IC-01** (High), **IC-02**, **IC-03**, **IC-07**, **IC-10** are the recovery-path gaps listed above.
- Duplicate purchase, cap, cash, service and water-right failures are specific, non-destructive and name a recovery tool.

## Regression scenarios

- **Positive:** each refusal leaves `state.ledger.postings.length`, `finance.cashCents` and `automationAssets.assets.length` unchanged; after calling the named recovery tool, the same action succeeds.
- **Negative:** a failed purchase must not mint an asset; a failed irrigation completion must not add `field.soil.waterMm` or increment `water.rights[].usedMl`; a `power_unavailable` Night must not create a work order.

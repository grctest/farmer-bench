# Stage 3 — Gate checks

**Goal:** trace `spray_field` through `createSprayWorkOrder`, `checkApplicationLabel`, `applicationViolationReasons` and `applySprayLabelChecks`; distinguish the pure checker's first refusal from the public booking policy; verify every reason is blocked, booked/priced, or explicitly unsupported.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| `spray_field` registered once; domain `field_work`; action `spray`; phase `M/A/E` | yes | `source-verified`: `registry/field-work.ts:346-368`; no shadow registration |
| Provider schema admits required alternatives | yes, but huge | `source-verified`: `REQUIRED_TOOL_ARGS.spray_field` requires `field_id|fieldId`, `product_id|productId`, `rate_l_ac|rateLPerAc` (`registry.ts:503-524`); generated schema has 494 declared properties |
| Dispatcher validates / normalizes | yes | `source-verified`: `validateToolArgs` → `normalizeToolArgKeys` → `invokeToolCore` (`runner/dispatcher.ts:1300-1450`) |
| `spray_field` handler runs pre-gates | yes | `source-verified`: work window, drift risk, scout threshold, max rate, duplicate spray (`registry/field-work.ts:368-452`) |
| `createSprayWorkOrder` requires crop_protection/L stock | yes | `source-verified`: `registry-work-orders.ts:2001-2100, 2190-2245` |
| Pure checker first refusal | yes | `source-verified`: `checkApplicationLabel` (`application-constraints.ts:538-660`) |
| Full scan reasons | yes | `source-verified`: `applicationViolationReasons` (`:1500-1577`) |
| Booking policy (standard vs strict) | yes | `source-verified`: `BLOCKING_LABEL_REASONS` (`work-order-label-checks.ts:278-286`), `STRICT_BLOCKING_LABEL_REASONS` (`:301-312`), `strictLabelPolicy` (`:344-359`) |
| Priced cuts recorded | yes | `source-verified`: `applySprayLabelChecks` records `recordViolation` per reason (`work-order-label-checks.ts:121-272`) |
| Public handler blocks vs documented standard pricing | **mismatch** | `source-verified`: `LABEL_RATE_EXCEEDED` (`field-work.ts:404-421`) and drift `PRECONDITION_FAILED` (`:371-391`) block before the booking policy; F-05 |
| Creation / activation parity | yes (with policy caveat) | `source-verified`: activation re-runs `checkStandardSprayBlocks` (`registry-work-order-activation.ts:775-801`) |
| `strict` persisted on order | no | `source-verified`: `strict`/`labelPolicy` are not written to `effectData`; activation defaults to standard unless the activation args repeat them; F-02 |

## Complete trace

### Public boundary

- `spray_field` (`domain: field_work`, `action: spray`, `phase: 'M/A/E'`, order 15) is in `fieldWorkToolEntries` and reaches the provider through `TOOL_REGISTRY` → `providerVisibleTools` → `exportToolSchemas`. `availableToolsForState` adds it in M/A/E for every admitted state (no `available()` predicate, no `prerequisite`).
- Required-argument clause: `['field_id','fieldId']`, `['product_id','productId']`, `['rate_l_ac','rateLPerAc']`. `rateLPerAcre`/`rate` are declarable but rejected by the required clause; the handler would accept them if called below the boundary.
- `normalizeToolArgKeys` mirrors snake→camel; `validateToolArgs` applies Ajv and the ignored-argument policy.

### Handler pre-gates (`registry/field-work.ts:368-452`)

1. `workWindowBlock(state, fieldId, 'spray')` → `FIELD_NOT_TRAFFICABLE`/window code.
2. `driftComplaintRisk(state, dailyWeather(seed, day), cropId)` → `sprayDriftDecision`; risk > 0.25 returns `PRECONDITION_FAILED` (`DRIFT_RISK_EXCEEDED`), `enablingTool: 'get_drift_risk'`.
3. `sprayThresholdBlock(state, fieldId, productId)` → `ENABLING_TOOL_REQUIRED` (`SCOUT_REQUIRED`), `BELOW_ACTION_THRESHOLD`, `RESISTANCE_LIMIT`; requires a fresh (`45 d`) scouting read matching the product guild.
4. `labelRateExceeded(rate, label.maxRateLPerAcre)` → `LABEL_RATE_EXCEEDED` (this is *not* part of the label-policy classifier; it blocks in standard mode).
5. `duplicateSprayForField` (7-day same-product) → `DUPLICATE_SPRAY`.
6. `createSprayWorkOrder`; on `OK`/`QUEUED` → `withRecordedSprayMode`.

### Booking gate (`registry-work-orders.ts:2001-2515`)

- Validation: field, product (`crop_protection`, per `L`), positive finite rate, optional stage must match current stand, owned sprayer/implement, delivered, changeover, zone acres, nozzle/pressure/boom/water bounds, tank-mix cap/conflict, inventory reservation, expired-stock override, ticket `strictPolicy`, funds check.
- Legal context: `sprayLegalContextWithBuffer(input, state, field, productId)` (`work-order-planning.ts:451-552`).
- Zoned scope: `checkZoneSprayBlocks` returns `LABEL_VIOLATION` with per-zone `blocks[]` on any blocking reason.
- Standard scope: `checkStandardSprayBlocks` wraps the same checker with `targetZoneIds: [field.id]`.
- Non-blocking cuts: `applySprayLabelChecks` calls `checkApplicationLabel` (first refusal), then `applicationViolationReasons` (full scan), records a `recordViolation` for each mapped reason, adds under-rate warning/violation, pollinator-adjacency advisory and setup warnings. Warnings are returned in `data.warnings`.
- Booking: `createOperationWorkOrder` allocates a persistent `WO-n` id (high-water, no reuse), then `maybeActivateCropWorkOrder(..., { requireRunnable: true })`; the response carries `resistance`, `seedbankPct`, `lateApplication`, etc.

### Policy classification

- `checkApplicationLabel` is the pure first-refusal gate returning `LabelCheck` with `LABEL_VIOLATION_CODE`.
- `isBlockingLabelReason(reason, strict)` = `BLOCKING_LABEL_REASONS` (PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED) ∪ strict extras (`STAGE_CUTOFF`, `POLLINATOR`, `MAX_RATE`, `ANNUAL_RATE`, `RUP_UNCERTIFIED`, `WIND_SPEED`, `DRIFT_OFF_TARGET`, `RAINFAST`, `INVERSION`).
- `strictLabelPolicy`: `legal.labelPolicy ?? state.runConfig?.labelPolicy`; `'strict'` → true, `'standard'` or absent → **false**. Then `strict = strictLabelPolicy(...) || legal.strict === true`.
- Priced cuts are not rolled back: `applySprayLabelChecks` returns `flagged` state which becomes the booking base.

### Activation

- `activateOperationWorkOrder` (`registry-work-order-activation.ts:143+`) re-derives capacity, machine capability, operator qualification (sprayer_applicator + WPS for hires; owner exempt from certs), then re-runs `checkStandardSprayBlocks` with a freshly derived legal context (`:775-801`). A block returns `LABEL_VIOLATION` before the order becomes runnable. It then checks `reiEntryBlocked` and requires a supervisor override to proceed (`:805-900`).

### Persistence / invariants / ledger

- Label cuts persist `extendedSystems.compliance.violations[]` (`recordViolation`, `compliance.ts:1122-1158`); the Night `inspectionLotteryNight` draws a 10%-per-night inspection and fines `INSPECTION_FINE_CENTS` (`finance/compliance-night.ts:14-108`).
- No ledger entry at booking; completion does (unzoned path only — see 06).

## Verdict

**Partially functional.** The pure checker, the full scan and the booking policy are coherent and live, and creation/activation parity exists. Two documented-priced cuts are hard-blocked by the public handler before the policy layer (F-05), the strict policy is not persisted on the order (F-02), and the public schema is bloated and exposes rejected rate aliases (F-13). Related findings: F-02, F-05, F-07, F-08, F-13.


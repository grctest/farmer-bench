# Stage 9 — Rotation-aware planning (field history)

**Verdict: Partially functional** [source-verified]. Runtime not re-probed. Rotation quality is read before a planting work order is accepted and reaches `seedQuality`; a too-short interval/consecutive susceptible crop is penalised (and refused under opt-in strict policy). But on zoned fields the settled stand pays the penalty twice (FH-A) and the preview omits the legume credit (FH-E), so the published factor does not equal the applied factor.

## Gate classification

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `plant_field`/zoned planting tools expose `rotationPolicy`; `get_field_status` shows history. |
| Reachable | Pass | History available in state; strict rejection names `plant_field` as enabling tool and says rotate or wait. |
| Executed | Pass | `rotationAcceptance` strict verdict and `plantingRotationQuality` run in booking handler. |
| Effective | **Fail (FH-A, FH-E)** | Published factor (0.96) differs from settled factor (~0.93) on zoned fields; legume credit missing from zoned preview. |
| Observable/recoverable | Pass | Penalty visible in `get_field_status.fieldHistory` and `rotationPathogenPressure`; `ROTATION_REJECTED` is specific and non-destructive. |
| Settled/durable | Pass | `seedQuality` persists on the work-order effect and reaches the stand. |
| Repeatable/economical | Partial (technical) | Second cycle works; economics not probed. |

## Evidence matrix

| Claim | Source symbol | Class | Notes |
|---|---|---|---|
| `plantingRotationQuality` read before acceptance | `registry-work-order-planting.ts:1537-1541` (whole field), `:2112-2116` (zoned) | source-verified | Feeds `seedQuality` at `:1570`, `:2123` |
| `rotationAcceptance` strict gate | `registry-work-order-planting.ts:1509-1535`; `field-history.ts:201-209` | source-verified | `ROTATION_REJECTED`, `enablingTool:'plant_field'`, advice |
| Too-short interval / consecutive refused or penalised | `field-history.ts:175-199`; `crop-quality.ts:643-678`; `lat.md/tests/unit-root.md:281` (opt-in strict) | source-verified | Advisory by default, strict is opt-in |
| Agent sees penalty before committing | `observability.ts#get_field_status:1115-1121`, `:689-695`; strict verdict data `:1524-1533` | source-verified | Field-level; per-zone gap FH-C |
| Published factor vs settled factor | `plantingRotationQuality` returns one factor; `agronomy.ts:2038-2046` multiplies two | source-verified | **FH-A** |
| Legume credit in preview | legacy branch only (`field-history.ts:655`); zoned branch omits it | source-verified | **FH-E** |

## Complete trace

- **Public tool/action & schema:** `plant_field` with `cropId`, `fieldId`, `zoneId`/`zones`, optional `rotationPolicy:'strict'|'advisory'`, seed units/population; whole-field and zoned variants share schema aliases.
- **Registration & availability predicate:** `tools/registry-work-order-planting.ts` entries; phase/domain, cash, seed inventory, frost and trafficability gates; single registry entry.
- **Handler:** `registry-work-order-planting.ts:1509-1541` / `:2112-2123`; calls `rotationAcceptance` (strict) then `plantingRotationQuality`.
- **Engine mutation:** `WorkOrderEffectData.seedQuality = min(1, predictedSeedQuality * rotationQuality)`; stand's initial quality at completion.
- **Scheduler/Night caller:** planting completion writes stand `initialQuality`; agronomy tick overwrites `managementQuality` with the doubled factors (`agronomy.ts:2038`).
- **Persisted state & invariants:** work-order effect data, `FieldState.cropStand`, `fieldHistory` planting row (`withPlantingHistoryQuality`, `field-history.ts:663-679`), bounded history invariants.
- **Observation/alert:** `get_field_status` history + pathogen pressure; strict refusal with reasons and enabling tool; `get_zone_detail` enabling tool on zone-scope refusals.
- **Ledger/NAV settlement:** `seedQuality` → stand yield/quality → lot value; no direct cash at booking.
- **Exact source symbols:** `field-history.ts#rotationAcceptance`, `#plantingRotationQuality`, `#zonedRotationPenaltyFactor`; `registry-work-order-planting.ts:1509-1541,2112-2123`; `agronomy.ts:2038-2046`.

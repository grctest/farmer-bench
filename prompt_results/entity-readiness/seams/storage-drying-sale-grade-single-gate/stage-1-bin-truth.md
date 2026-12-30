# Stage 1 — Bin truth

## Scope

`binMixingDecision` derives spread moisture from the resident lots and the incoming lot, not a caller-supplied moisture.

## Trace (evidence class: source-verified)

| Element | Detail |
|---|---|
| Public tool | `manage_storage` (`action: enter_bin` / `move`) — `src/farmbench/tools/registry/storage.ts:2593`; read via `get_storage_status` (`src/farmbench/tools/registry/observability.ts:247`) |
| Handler | `enterBin` calls `binMixingDecision(lot.moisturePct, residentMoistures, undefined, incomingHandlingClass, residentHandlingClasses)` (`storage.ts:2939`); `transferMixingGate` calls the same helper for `move` (`storage.ts:2002`) |
| Engine mutation | `binMixingDecision` (`src/farmbench/engine/storage-logistics.ts:1331`) computes `spread = max |incoming − resident|` from persisted `moisturePct` only; no caller moisture input exists on the tool schema. Also compares persisted `storageQuality.handlingClass`. Refuses `BIN_MOISTURE_SPREAD` / `BIN_HANDLING_CLASS_MISMATCH` over the limit. |
| Night caller | Mixing spoilage is applied once to the persist, not to a caller label: `grainNightShrinkLossBase` in `src/farmbench/engine/drying.ts:729` calls `binMixingSpoilageShare(spreadPct)` and `binMixingSpoilageLoss(...)` from `storage-logistics.ts:1380`; settlement also downgrades via `binGradeAfterMixing` (`src/farmbench/engine/elevator.ts:807`) at `logistics.ts:1871` |
| Observation | `get_storage_status` returns per-lot `moisturePct`, `wetHoldingHours`, `mycotoxinIndex`, `siloHeatingRisk` status (`grainStorageRiskReadout`, `src/farmbench/engine/drying.ts:1834`); mixing refusals echo `spreadPct`, `residentMoistures`, `handlingClass` (`storage.ts:2941`) |
| Ledger effect | None at decision time; the mixing loss is a quantity/value reduction on the Night shrink, not a cash posting |
| Source symbols | `src/farmbench/engine/storage-logistics.ts#binMixingDecision`, `#binMixingSpoilageShare`, `#binMixingSpoilageLoss`; `src/farmbench/engine/elevator.ts#binGradeAfterMixing` |
| Evidence class | source-verified |

## Stage verdict

**Fully functional (source-verified).** Spread is derived from persisted lot moisture and handling class at both `enter_bin` and `move`; the incoming moisture is the lot's own persisted reading. `get_storage_status` exposes the same persisted risk fields. Not runtime-probed.

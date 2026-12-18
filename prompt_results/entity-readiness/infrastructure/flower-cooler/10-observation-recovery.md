# Stage 10: Observation and recovery

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_storage_status`, `get_infrastructure_status`, `buildObservation` alerts |
| Reachable | PASS | phase `*`/`M/A/E`; no prerequisite for reading state |
| Executed | PASS | alerts are assembled from `flowerCoolerStructures`, `flowerCoolerAlerts` |
| Effective | PARTIAL | full/failed alerts and lot temp/RH/vase life exist; no consolidated killer readout |
| Observable and recoverable | FAIL | `COOLER_FULL`/`COOLING_REQUIRED` unregistered → `HARNESS_ERROR`; `hold_flowers` hint misroutes |
| Settled and durable | PASS | alerts derive from persisted state and are stable-id keyed |
| Repeatable and economical | NOT VERIFIED | no seeded agent retry loop executed |

## Trace

- **Observation:** `src/farmbench/engine/observe.ts#buildObservation` publishes `flowerEnterprise` (margin, grade ladder, cull share, enabling tools) when flower activity exists (lines ~4358–4366), but grep of `observe.ts` shows no cooler load/setpoint/condition view. `src/farmbench/engine/observe-alerts.ts#flowerCoolerAlerts` emits `flower_cooler:<id>:COOLING_REQUIRED` (severity high, reason, spoilage factor) and `flower_capacity:<id>:COOLER_FULL` (held/capacity, enabling tool `sell_product`), plus per-lot `NON_BUSHEL_LOT` alerts; it is spread into all alerts at line ~3016.
- **Lot status:** `src/farmbench/tools/registry/observability.ts#getStorageStatus` publishes `flowerLots[]` with grade, vase-life remaining/initial, turgor, damage, `holdingTempC`, `holdingRhPct`, raw `enablingTool: 'hold_flowers'`, and `flowerEnablingTools: ['hold_flowers','manage_storage']` (lines ~342–394). No nights-held, spoilage-factor or structure-condition field is published.
- **Notice hints:** `noticeEnablingTool` resolves `FLOWER_COOLER_READOUT: 'hold_flowers'` through the alias table to `hold_produce` (FC3-HOLD-FLOWERS-ALIAS). `holdFlowers` itself overwrites the gate's next-step hint with `hold_flowers` (FC3-HINT-OVERRIDE).
- **Rejection semantics:** handlers return unchanged `state` with specific codes (`COOLER_FULL`, `COOLING_REQUIRED`, `NON_ORNAMENTAL_LOT`, `INVALID_QUANTITY`), but the dispatcher's `isKnownToolCode` guard rejects the first two as unregistered and records a harness fault (FC3-COOLER-CODES-UNREGISTERED). Retry/recovery is therefore not honest at the wire boundary.
- **Deadlines:** `src/farmbench/engine/flower-enterprise.ts#advanceFlowerEnterpriseNight` (live caller `labor-system.ts#advanceFlowerEnterpriseNight`) emits stable-id expiry/settlement notices and mirrors deadlines onto the deadline wall; nothing here settles or prices a sale.

## Entity-specific checks

- Reports load, temperature, RH, nights held, spoilage risk, condition, next tool: **partial** (no consolidated view; FC3-OBSERVATION-GAP).
- Rejection codes specific and non-destructive: **no** at dispatcher (FC3-COOLER-CODES-UNREGISTERED).
- Retry/recovery without losing bunches: handler-level yes; wire-level no.

## Findings

- FC3-COOLER-CODES-UNREGISTERED (Critical), FC3-HOLD-FLOWERS-ALIAS (High), FC3-HINT-OVERRIDE (Medium), FC3-OBSERVATION-GAP (Medium). See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).

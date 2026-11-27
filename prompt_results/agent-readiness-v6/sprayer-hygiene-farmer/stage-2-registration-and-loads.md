# Stage 2: Registration and loads — sprayer-hygiene farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

Machine registration, pesticide records, mode-of-action mapping, caps, quantity/shelf-life units and the stored-product → spray-inventory link.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `manage_sprayer` register/inventory (`field_work`, `M/A/E`), single entry at order 93.1 | source-verified |
| Provider schema / aliases | Fallback keys include `machineId/machine_id`, `productId/product_id`, `quantityL`, `shelfLifeDays`, `legal`; handler also accepts `verb` (omitted from fallback) | source-verified |
| Dispatcher validation | `numberArg(input,'quantityL',0)`, `numberArg(input,'shelfLifeDays',365)`; positive quantity checked in engine | source-verified |
| Handler | `tools/registry/sprayer-hygiene.ts:44-63` (register), `:147-174` (inventory) | source-verified |
| Engine mutation | `engine/sprayer-hygiene.ts#registerSprayer` (174-199) appends a bounded machine; `#inventoryPesticide` (554-588) appends a bounded storage record with `PRODUCT_MODE` mapping at line 17 | source-verified |
| Scheduler / Night caller | `drainSprayerForLayUp` (414) clears residue at lay-up via `machinery-system.ts:1614` | source-verified |
| Persisted state / invariants | `MAX_SPRAYER_MACHINES=12`, `MAX_STORAGE_RECORDS=24`; duplicate id → `ALREADY_CONTAINED`, cap → `RECORD_CAP_EXCEEDED`; `assertSprayerHygieneState` enforces bounds | source-verified |
| Observation / alert | `status` lists machines and stored expiry; `sprayerHygieneAlerts` flags residue and expired stock | source-verified |
| Ledger / NAV / scoring | Registration and inventory post `costCents: 0` — no cash movement, no purchase | source-verified |

## Positive path

`register` with a non-empty `machineId` creates the opt-in seam; `inventory` with a known `PRODUCT_MODE` product, positive `quantityL` and `shelfLifeDays>0` stores an expiry-stamped lot (`expiryDay = min(365, day + floor(shelfLifeDays))`).

## Negative / guard path

Empty `machineId` → `VALIDATION_ERROR`; duplicate → `ALREADY_CONTAINED`; 13th machine or 25th storage record → `RECORD_CAP_EXCEEDED`; unknown product or non-positive quantity → `VALIDATION_ERROR`. Rejections return the pristine `state` (non-destructive).

## Exact source citations

- `src/farmbench/engine/sprayer-hygiene.ts#PRODUCT_MODE`, `#registerSprayer`, `#inventoryPesticide`, `#storageEfficacyFactor`
- `src/farmbench/tools/registry/sprayer-hygiene.ts#manage_sprayer`
- `src/farmbench/engine/state/invariants-extra.ts#assertSprayerHygieneState`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

- **M-36-1 (Medium):** `registerSprayer` (line 179) checks only `machineId.length===0`; it never checks `state.machinery` or catalog equipment. Any invented id becomes a "registered sprayer". Fix: require a delivered/identifiable machine id.
- **H-36-2 (High):** `inventoryPesticide` (554-588) accepts caller-set litres and shelf life with no purchase or ledger; `storageEfficacyFactor` (627-641) uses `.find()` — the first product match only — ignoring quantity, later lots, and the fact that more stock may be fresh. Stored quantity is never decremented by `createSprayWorkOrder` (which reads `state.inventory` lots instead, see `registry-work-orders.ts:1568-1574`), so the "stored pesticide → spray inventory" link is absent.
